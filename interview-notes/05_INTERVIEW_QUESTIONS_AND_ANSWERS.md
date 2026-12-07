# 05. Senior Interview Questions, Answers & Elevator Pitch (6+ YOE)

---

## 1. The 2-Minute Senior Architecture Pitch

> *"I architected a 7-microservice, event-driven Banking and Real-Time Fraud Detection platform using Java 21, Spring Boot 4, Spring Cloud Gateway, Apache Kafka, Redis, and MySQL.*
>
> *At the edge, a reactive Spring Cloud Gateway enforces zero-trust security—verifying HS256 JWTs against a Redis denylist for instant logout revocation, validating HMAC-SHA256 payload signatures with a 600-second Redis nonce store to block replay attacks, and applying IP-based token-bucket rate limiting. Our dedicated Auth Service handles BCrypt registration, JWT issuance, and refresh-token rotation with family-wide revocation if token reuse is detected.*
>
> *For money transfers, I implemented a Hybrid SAGA without 2PC locks: `transaction-service` synchronously reserves sender funds via OpenFeign under `PESSIMISTIC_WRITE` row locks in `account-service`, then persists the transaction and event atomically using the Transactional Outbox Pattern. An independent Fraud Detection Service consumes the Kafka stream and runs sub-millisecond Redis velocity, moving-average anomaly, and balance-ratio checks.*
>
> *Clean transactions settle idempotently via `AccountProcessedEvent` tracking and fan out to `notification-service` (real SMTP delivery with SHA-256 claim-based idempotency and Dead Letter Topics). Suspicious transactions trigger a constant-time verified OTP flow in Redis with attempt limits and cooldowns, automatically issuing SAGA compensating refunds and freezing accounts on brute-force failures or timeouts. Finally, `payment-service` handles Razorpay order creation, HMAC-verified webhooks, `REQUIRES_NEW` retry accounting, and its own transactional outbox."*

---

## 2. Deep-Dive Technical Q&A

### Q1. How do you prevent dual-write inconsistencies between MySQL and Kafka?
**Answer:** *"We implemented the **Transactional Outbox Pattern** in both `transaction-service` (`OutboxMessage`) and `payment-service` (`OutboxEvent`). Business entities and outbox rows are committed inside a single local MySQL `@Transactional` boundary. A scheduled `OutboxPublisher` polls `PENDING` records every 5 seconds, blocks on Kafka broker acknowledgment with a 10-second timeout, and marks rows `PUBLISHED`. If Kafka is unreachable, events remain `PENDING` and retry safely."*

### Q2. How did you design zero-trust security at the API Gateway?
**Answer:** *"Two layers work together on reactive WebFlux:*
1. ***JWT + Instant Revocation:** `SecurityConfig` configures `NimbusReactiveJwtDecoder` (HS256) and checks Redis `jwt:denylist:{jti}` on every authenticated request, so logged-out tokens are rejected immediately instead of remaining valid until expiry.*
2. ***Payload Integrity & Anti-Replay (`PayloadIntegrityFilter`):** Validates `X-Client-Id`, `X-Timestamp` (300s window), SHA-256 `X-Content-Hash`, and `X-Signature` (HMAC-SHA256), then calls Redis `setIfAbsent` on `payload:nonce:{clientId}:{nonce}` (600s TTL) to reject replay attacks and re-wraps the buffered request body."*

### Q3. How does Refresh Token Rotation detect token theft?
**Answer:** *"In `auth-service`, refresh tokens are stored as SHA-256 hashes tagged with a `familyId`. On `/refresh`, the service executes an atomic `revokeToken()` update. If an already-revoked token is replayed—or a concurrent race causes `updated != 1`—`AuthService` immediately calls `revokeAllByFamilyId()`, invalidating the entire session chain."*

### Q4. How do you guarantee race-free balance updates and Kafka consumer idempotency?
**Answer:**
- ***Row-level locking:** `AccountRepository.findByAccountNumberForUpdate` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) for debits, credits, and blocks.*
- ***Account credit idempotency:** `AccountProcessedEventRepository.insertIfAbsent(transactionId, eventId, ...)` skips duplicate `transaction.completed` deliveries.*
- ***Transaction state idempotency:** `updateToPendingVerificationIfProcessing` atomically claims `PROCESSING -> PENDING_VERIFICATION` in SQL.*
- ***Notification idempotency:** `NotificationIdempotencyService` hashes `eventId|type|account` with SHA-256, claims it in `ProcessedNotification`, and deletes the claim if `JavaMailSender` fails so Kafka retries cleanly.*

### Q5. How are failed Kafka messages and Razorpay webhooks handled without losing data?
**Answer:**
- ***Kafka DLTs:** `fraud-detection-service` (`FraudKafkaConfig`) retries 3x with exponential backoff (`1s -> 2s -> 4s`) to `<topic>.DLT`; `notification-service` (`KafkaConsumerConfig`) uses `AckMode.RECORD`, retries 3x (`1s -> 2s -> 4s`) to `<topic>-dlt`, and exposes `/api/v1/notifications/reprocess/payment-failed`.*
- ***Webhook Retries:** `PaymentController` verifies raw bytes via `HmacSHA256` (`MessageDigest.isEqual`) and saves `WebhookEvent` (`RECEIVED`). `WebhookEventProcessor` polls every 5s; failures call `WebhookEventRetryService.recordFailure` with `Propagation.REQUIRES_NEW` so retry counts commit even when the main transaction rolls back (max 5 attempts -> `FAILED`).*

### Q6. How did you handle concurrent aggregation and heavy exports in `account-service`?
**Answer:** *"Dashboards use `CompletableFuture` on a dedicated `dashboardExecutor` (`core=3`) to fan out parallel DB counts/sums (`allOf`), Feign transaction history (`thenCombine`), and Feign notification preferences (`thenCompose`). CSV exports run on `@Async("reportTaskExecutor")` (`core=2, max=5`) via `ReportGenerationWorker`, while download validates normalized paths against `generated-reports/` to prevent path traversal."*

### Q7. How did you harden OTP verification against brute-force and timing attacks?
**Answer:** *"In `TransactionService` and `OtpService`, OTPs are generated with `SecureRandom`, verified in constant time via `MessageDigest.isEqual()`, limited to 5 attempts (`verification:attempts:{txId}`) before triggering SAGA compensation + account blocking, and resend requests enforce a 60-second Redis `setIfAbsent` cooldown and max 3 resends in 30 minutes."*
