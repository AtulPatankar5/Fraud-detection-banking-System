# 01. Services Architecture Deep Dive (All 7 Modules)

This document covers every microservice in the platform, including exact ports, databases, controllers, concurrency configurations, security filters, and inter-service integrations verified in the codebase.

---

## 1. API Gateway (`api-gateway`)
- **Port:** `8080`
- **Tech:** Java 21, Spring Boot `4.0.0`, Spring Cloud `2025.1.4`, `spring-cloud-starter-gateway-server-webflux`, `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server`, `spring-boot-starter-data-redis-reactive`, `spring-boot-starter-actuator`.
- **Key Files:**
  - `application.yaml`, `application-dev.yaml`, `application-prod.yaml`
  - `security/SecurityConfig.java`, `security/PayloadIntegrityFilter.java`, `security/HmacSignatureUtil.java`, `security/CustomAuthenticationEntryPoint.java`
  - `config/RateLimiterConfig.java`, `config/PayloadSecurityProperties.java`, `config/RedisConfig.java`

### Responsibilities & Implementation Details:
1. **Reactive Reverse Proxy Routing:** Routes `/api/v1/auth/**` (`8086`), `/api/v1/accounts/**` (`8081`), `/api/v1/transactions/**` (`8082`), and `/api/v1/payments/**` (`8083`) using `dev` (`localhost`) and `prod` (Docker DNS) profiles.
2. **Distributed Rate Limiting:** `RateLimiterConfig.userKeyResolver()` keys Redis token-bucket counters by client IP (`10 req/s`, burst `20` for auth/accounts/transactions; `5 req/s`, burst `10` for payments).
3. **JWT Validation + Instant Revocation (`SecurityConfig`):**
   - Public routes: `/actuator/health`, `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/refresh`. All other routes require authentication.
   - `NimbusReactiveJwtDecoder` verifies `HS256` signature and standard claims, then checks Redis `jwt:denylist:{jti}` (`TokenRevokedException` if present).
4. **Zero-Trust Payload Integrity (`PayloadIntegrityFilter`, order `-100`):**
   - Validates `X-Client-Id`, `X-Timestamp` (within `300s`), `X-Nonce`, `X-Content-Hash` (SHA-256 of body up to `1MB`), and `X-Signature` (HMAC-SHA256 over method + path/query + timestamp + nonce + hash).
   - Stores `payload:nonce:{clientId}:{nonce}` atomically in Redis via `setIfAbsent` (`600s` TTL) to defeat replay attacks, and re-wraps the body via `ServerHttpRequestDecorator`.

---

## 2. Auth Service (`auth-service`)
- **Port:** `8086`
- **Database:** MySQL (`e_auth_service_db`) + Redis (`6379`)
- **Tech:** Java 21, Spring Boot `4.0.0`, `spring-boot-starter-oauth2-resource-server`, `spring-security-oauth2-jose`, `spring-boot-starter-security`, `spring-boot-starter-data-jpa`, `spring-boot-starter-data-redis`.
- **Key Files:** `AuthController.java`, `AuthService.java`, `JwtService.java`, `JwtDenylistService.java`, `RefreshTokenService.java`, `AuthUser.java`, `RefreshToken.java`, `Role.java`.

### Responsibilities & Endpoints (`/api/v1/auth`):
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/register` | Normalizes email, checks duplicate, hashes password with BCrypt, saves `AuthUser` (`Role.USER`). |
| `POST` | `/login` | Validates BCrypt password, mints HS256 JWT (`15m` expiration, `jti`, `userId`, `role`) & refresh token (`7d`). |
| `POST` | `/refresh` | Hashes incoming refresh token (SHA-256), atomically revokes old token, rotates new token in same `familyId`. **Reuse detection** revokes the entire `familyId`. |
| `POST` | `/logout` | Writes access token's `jti` into Redis `jwt:denylist:{jti}` for remaining TTL and revokes the entire refresh-token family in MySQL. |

---

## 3. Account Service (`account-service`)
- **Port:** `8081`
- **Database:** MySQL (`a_account_service_db`)
- **Tech:** Java 21, Spring Boot `4.0.0`, Spring Cloud `2025.1.4`, OpenFeign, Spring Kafka, Spring Data JPA, Actuator.
- **Key Files:** `AccountController.java`, `AccountReportController.java`, `AccountService.java`, `AccountEventConsumer.java`, `AccountReportService.java`, `ReportGenerationWorker.java`, `AccountRepository.java`, `AccountProcessedEventRepository.java`, `DashboardExecutorConfig.java`, `ReportExecutorConfig.java`.

### Core Capabilities:
1. **Concurrency-Safe Balance Updates:** `AccountRepository.findByAccountNumberForUpdate()` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) to prevent lost updates during concurrent `debitBalance`, `creditBalance`, and `blockAccount`.
2. **Idempotent Kafka Consumption:** `AccountProcessedEventRepository.insertIfAbsent(transactionId, eventId, "TRANSACTION_COMPLETED")` deduplicates `transaction.completed` credits. Also consumes `fraud.detected` to block compromised accounts.
3. **Parallel `CompletableFuture` Dashboards:** Uses `dashboardExecutor` (`core=3, max=3, queue=20`) for:
   - `GET /dashboard/summary`: parallel counts & total balance query (`CompletableFuture.allOf`).
   - `GET /{accountNumber}/dashboard`: parallel account + OpenFeign `TransactionServiceClient` history (`thenCombine`).
   - `GET /{accountNumber}/notification-dashboard`: chained `thenCompose` calling OpenFeign `NotificationServiceClient`.
4. **Asynchronous CSV Report Generation (`/api/v1/accounts/reports`):**
   - `POST /reports?requestedBy=...` persists `AccountReport` (`PENDING`) and triggers `@Async("reportTaskExecutor")` worker (`core=2, max=5, queue=20`) to stream CSV files into `generated-reports/`.
   - `GET /reports/{reportId}` polls status; `GET /reports/{reportId}/download` validates path normalization to block directory traversal.

---

## 4. Transaction Service (`transaction-service`)
- **Port:** `8082`
- **Database:** MySQL (`b_transaction_service_db`) + Redis (`6379`)
- **Tech:** Java 21, Spring Boot `4.0.0`, Spring Cloud `2025.1.4`, OpenFeign, Spring Kafka, Spring Data Redis, Spring Data JPA.
- **Key Files:** `TransactionController.java`, `TransactionService.java`, `TransactionEventConsumer.java`, `OtpService.java`, `OutboxService.java`, `OutboxPublisher.java`, `TransactionRepository.java`, `OutboxMessageRepository.java`.

### Core Capabilities:
1. **Hybrid SAGA Transfer (`POST /api/v1/transactions/transfer`):**
   - Validates sender account & email via `AccountServiceClient`, deducts sender balance synchronously via Feign (`PUT /deduct`), persists `Transaction` (`PROCESSING`), and writes `TransactionInitiatedEvent` to `OutboxMessage` inside the same local `@Transactional` boundary.
2. **Transactional Outbox (`OutboxPublisher`):** `@Scheduled(fixedDelay = 5000)` polls `PENDING` outbox rows, publishes to Kafka with a `10s` `.get()` broker acknowledgement, and marks `PUBLISHED` (or increments `attempts` on error).
3. **Hardened 2FA OTP Engine (`OtpService` + `verifyOtp` + `resendOtp`):**
   - `OtpService` uses `SecureRandom`, idempotent `operationKey` (`verification:otp:operation:{txId}:{resendCount}`), active OTP (`verification:otp{txId}`, `5m` TTL), and attempts counter (`verification:attempts:{txId}`).
   - `verifyOtp` uses constant-time `MessageDigest.isEqual(...)`. Allows up to `5` attempts before deleting keys, emitting `fraud.detected`, and running SAGA compensation (`creditBalance` refund + `FLAGGED` + `transaction.refunded`). Expired OTP triggers immediate SAGA refund.
   - `POST /{transactionId}/resend-otp` enforces a `60s` Redis cooldown (`setIfAbsent`) and max `3` resends per `30m`.
4. **Atomic Idempotent State Transitions:** `TransactionRepository.updateToPendingVerificationIfProcessing(...)` ensures duplicate `verification.required` events cannot re-trigger OTP generation.

---

## 5. Fraud Detection Service (`fraud-detection-service`)
- **Port:** `8084`
- **State Store:** Redis (`6379`) — no relational database.
- **Tech:** Java 21, Spring Boot `4.0.0`, Spring Cloud `2025.1.0`, OpenFeign, Spring Kafka, Spring Data Redis, Actuator.
- **Key Files:** `FraudDetectionEventConsumer.java`, `FraudDetectionService.java`, `FraudKafkaConfig.java`, `AccountServiceClient.java`.

### Real-Time Scoring & Error Handling:
1. **Rule 1 — Velocity Check:** Redis `INCR` on `fraud:velocity:{accountNumber}` with `60s` `EXPIRE` on first hit; flags if `count > 5`.
2. **Rule 2 — Moving Average Anomaly:** Redis `fraud.avg_amount:{accountNumber}` stores `BigDecimal` baseline; flags if `amount > 5x` baseline and updates `(avg + amount) / 2` (`RoundingMode.HALF_UP`).
3. **Rule 3 — Balance Ratio Drain:** Calls `AccountServiceClient.getBalance()` via OpenFeign; flags if `amount > 90%` (`0.90`) of balance.
4. **Kafka Resiliency (`FraudKafkaConfig`):** `DefaultErrorHandler` retries `3` times with exponential backoff (`1s`, `2x`, max `10s`) and publishes unrecoverable/invalid messages (`InvalidFraudCheckRequestException` non-retryable) to `<topic>.DLT`.

---

## 6. Notification Service (`notification-service`)
- **Port:** `8085`
- **Database:** MySQL (`d_notification_service_db`)
- **Tech:** Java 21, Spring Boot `4.0.0`, Spring Cloud `2025.1.0`, OpenFeign, Spring Kafka, `spring-boot-starter-mail`, Spring Data JPA.
- **Key Files:** `NotificationService.java`, `EmailService.java`, `NotificationIdempotencyService.java`, `KafkaConsumerConfig.java`, `NotificationPreferenceController.java`, `NotificationRecoveryController.java`, `EmailTestController.java`, `ProcessedNotification.java`.

### Core Capabilities:
1. **6 Kafka Topic Consumers:** Listens to `transaction.otp.generated`, `transaction.completed` (`concurrency = "3"`), `fraud.detected`, `transaction.refunded`, `payment.completed`, and `payment.failed`.
2. **SHA-256 DB Idempotency:** `NotificationIdempotencyService` builds a deterministic key `SHA-256(eventId | notificationType | recipientAccount)`, claims it in `ProcessedNotification`, executes email dispatch, marks `SENT`, and releases claim on failure so Kafka retries cleanly.
3. **Real SMTP Email Delivery (`EmailService`):** Fetches customer email from `AccountServiceClient` via OpenFeign (with masked account logging `****1234`) and sends emails via `JavaMailSender`.
4. **DLT & Manual Recovery (`KafkaConsumerConfig`, `NotificationRecoveryController`):** `AckMode.RECORD`, `3` retries (`1s`, `2x`, max `5s`) routing failures to `<topic>-dlt`; exposes `POST /api/v1/notifications/reprocess/payment-failed` and `GET /api/v1/notifications/preferences`.

---

## 7. Payment Service (`payment-service`)
- **Port:** `8083`
- **Database:** MySQL (`c_payment_service_db`)
- **Tech:** Java 17, Spring Boot `4.0.0`, `com.razorpay:razorpay-java:1.4.10`, Spring Kafka, Spring Data JPA, Jackson, Actuator.
- **Key Files:** `PaymentController.java`, `PaymentService.java`, `WebhookSignatureVerifier.java`, `WebhookEventProcessor.java`, `WebhookEventRetryService.java`, `OutboxPublisher.java`, `Payment.java`, `WebhookEvent.java`, `OutboxEvent.java`.

### Core Capabilities:
1. **Razorpay Order API (`POST /api/v1/payments/create-order`):** Uses `RazorpayClient`, converts `BigDecimal` amount to minor units (`* 100` via `intValueExact()`), creates Razorpay order, persists `Payment` (`CREATED`).
2. **HMAC-SHA256 Webhook Security (`WebhookSignatureVerifier`):** Validates raw request bytes (`byte[]`) against `X-Razorpay-Signature` using `HmacSHA256` and constant-time `MessageDigest.isEqual` before JSON parsing; deduplicates by `x-razorpay-event-id` in `WebhookEvent`.
3. **Decoupled Webhook Processing & `REQUIRES_NEW` Retries:** `WebhookEventProcessor` polls `RECEIVED` webhooks every `5s`. Failures call `WebhookEventRetryService.recordFailure` (`Propagation.REQUIRES_NEW`) so attempt counts survive transaction rollbacks, stopping after `5` attempts (`FAILED`).
4. **Transactional Outbox (`OutboxPublisher`):** Updates `Payment` (`COMPLETED` / `FAILED`), marks `WebhookEvent` (`PROCESSED`), and persists `OutboxEvent` atomically in one transaction; `OutboxPublisher` publishes `payment.completed` / `payment.failed` to Kafka every `5s`.
