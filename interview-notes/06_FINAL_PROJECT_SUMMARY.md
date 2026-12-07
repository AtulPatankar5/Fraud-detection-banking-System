# 06. Final Complete Project Summary — Distributed Banking & Fraud Detection Platform

## 1. Complete Overview

This project is a **7-microservice, event-driven distributed banking platform** engineered with **Java 21 / 17**, **Spring Boot `4.0.0`**, **Spring Cloud `2025.1.x`**, **Apache Kafka (`7.4.0`)**, **Redis (`7-alpine`)**, **MySQL `8.0`**, **Razorpay Java SDK (`1.4.10`)**, and **Docker Compose**.

It solves core enterprise fintech challenges—**zero-trust edge security**, **distributed consistency without 2PC**, **sub-millisecond fraud scoring**, **reliable webhook ingestion**, **idempotent event processing**, and **non-blocking dashboard/report aggregation**—while maintaining strict **Database-per-Service** isolation across 5 MySQL schemas.

---

## 2. All 7 Modules & What Was Built in Each

| Module | Port | Database | Complete Implemented Scope |
| :--- | :---: | :--- | :--- |
| **`api-gateway`** | `8080` | Stateless | Reactive WebFlux gateway (`dev`/`prod` routes); IP token-bucket `RedisRateLimiter`; `SecurityConfig` (`NimbusReactiveJwtDecoder` HS256 + Redis `jwt:denylist:{jti}` check); `PayloadIntegrityFilter` (SHA-256 content hash, HMAC-SHA256 signature, 300s timestamp window, 600s Redis nonce replay guard). |
| **`auth-service`** | `8086` | `e_auth_service_db` | User registration (BCrypt), login issuing HS256 JWT (15m TTL, `jti`) + refresh token (7d TTL), SHA-256 hashed refresh-token rotation with family-wide revocation on reuse detection, and logout revoking JWT into Redis denylist + revoking token family. |
| **`account-service`** | `8081` | `a_account_service_db` | Unique 12-digit `SecureRandom` account creation (`SAVINGS` 100k / `CURRENT` 500k daily limits); `PESSIMISTIC_WRITE` row locking (`SELECT ... FOR UPDATE`); SAGA debit/credit/block APIs; `AccountProcessedEvent` Kafka idempotency; `CompletableFuture` parallel dashboards (`dashboardExecutor`); `@Async` CSV report worker (`reportTaskExecutor`) with path-traversal-safe download. |
| **`transaction-service`** | `8082` | `b_transaction_service_db` | Hybrid SAGA coordinator (`PROCESSING` -> `COMPLETED` / `PENDING_VERIFICATION` / `FLAGGED`); **Transactional Outbox** (`OutboxMessage`, `OutboxPublisher` 5s poll + 10s Kafka ack); atomic SQL status transition (`updateToPendingVerificationIfProcessing`); `OtpService` with `SecureRandom`, constant-time `MessageDigest.isEqual`, max 5 attempts, 60s resend cooldown, max 3 resends; SAGA compensation refunds & account block triggers. |
| **`fraud-detection-service`** | `8084` | Redis State | Consumes `transaction.initiated`; runs 3 rules: 60s Redis velocity (`> 5`), 5x exponential moving-average spike (`(avg + amt)/2` in `BigDecimal`), and `> 90%` balance drain via OpenFeign; `FraudKafkaConfig` with 3x exponential backoff retries (`1s->2s->4s`) to `<topic>.DLT`. |
| **`payment-service`** | `8083` | `c_payment_service_db` | Razorpay Java SDK `1.4.10` order creation (`* 100` minor units); HMAC-SHA256 raw-byte webhook verification (`WebhookSignatureVerifier`); `x-razorpay-event-id` deduplication (`WebhookEvent`); scheduled `WebhookEventProcessor` (5s) + `REQUIRES_NEW` retry counter (`WebhookEventRetryService`, max 5 -> `FAILED`); **Transactional Outbox** (`OutboxEvent`, `OutboxPublisher`) emitting `payment.completed` / `payment.failed`. |
| **`notification-service`** | `8085` | `d_notification_service_db` | Consumes 6 Kafka topics (`transaction.completed` concurrency=3, `transaction.otp.generated`, `fraud.detected`, `transaction.refunded`, `payment.completed`, `payment.failed`); SHA-256 claim-based DB idempotency (`ProcessedNotification`); real SMTP email via `JavaMailSender`; `KafkaConsumerConfig` (`AckMode.RECORD`, 3 retries -> `<topic>-dlt`); preferences & DLT reprocess endpoints. |

---

## 3. Complete Technology Inventory

- **Languages & Build:** Java `21` (6 services), Java `17` (`payment-service`), Apache Maven (`mvnw`), Project Lombok.
- **Spring Ecosystem:** Spring Boot `4.0.0`, Spring Cloud `2025.1.4` / `2025.1.0`, Spring Cloud Gateway Server WebFlux, Spring Security, OAuth2 Resource Server + `spring-security-oauth2-jose`, Spring Cloud OpenFeign, Spring Data JPA (Hibernate), Spring Kafka, Spring Data Redis (Sync & Reactive), Spring Boot Mail (`JavaMailSender`), Spring Boot Actuator, Jakarta Bean Validation, Jackson (`ObjectMapper` / `JsonMapper`).
- **Infrastructure & External SDKs:** Apache Kafka (`confluentinc/cp-kafka:7.4.0`), Apache Zookeeper (`cp-zookeeper:7.4.0`), Redis (`redis:7-alpine` with AOF persistence), MySQL `8.0`, Razorpay Java SDK `1.4.10`, Docker & Docker Compose (`banking-network`, healthchecks, `dev` & `prod` profiles).

---

## 4. All End-to-End Flows at a Glance

1. **Zero-Trust Auth & Gateway Flow:** Login -> BCrypt check -> HS256 JWT + Refresh Token -> Every protected API call passes Gateway `PayloadIntegrityFilter` (HMAC + SHA-256 + 600s Redis nonce), `JwtDecoder` (+ Redis `jwt:denylist:{jti}`), and IP `RedisRateLimiter`.
2. **Happy Path SAGA Transfer:** `POST /transfer` -> Feign `GET` email + `PUT /deduct` (under `PESSIMISTIC_WRITE`) -> Save `PROCESSING` + `OutboxMessage` -> Outbox publishes `transaction.initiated` -> Fraud checks pass -> `fraud.check.clean` -> `COMPLETED` + Outbox `transaction.completed` -> `account-service` credits receiver idempotently + `notification-service` sends debit/credit emails.
3. **Suspicious OTP & Compensation Flow:** Fraud anomaly -> `verification.required` -> Atomic DB update `PENDING_VERIFICATION` -> `OtpService` caches 6-digit OTP in Redis (`5m` TTL) -> User verifies via `/verify?otp=...` (max 5 attempts, `/resend-otp` 60s cooldown) -> Valid completes transfer; Expired refunds via SAGA `PUT /credit`; 5 wrong attempts emit `fraud.detected` (blocks account) + SAGA refund + `transaction.refunded`.
4. **Razorpay Payment & Webhook Flow:** `/create-order` -> Razorpay order -> Webhook `POST /webhook` -> HMAC-SHA256 raw-body check -> Deduplicate `WebhookEvent` (`RECEIVED`) -> `WebhookEventProcessor` updates `Payment`, writes `OutboxEvent`, marks `PROCESSED` -> `OutboxPublisher` emits `payment.completed` / `payment.failed` -> `notification-service` emails customer.
5. **Async Dashboards & CSV Reports:** Parallel `CompletableFuture` aggregation across MySQL + Feign (`dashboardExecutor`) and background CSV file generation (`reportTaskExecutor`) with path-traversal-safe download.
