# 03. Kafka & Redis Deep Dive (Verified Contracts)

---

## 1. Apache Kafka Event Backbone (Port `9092`, Confluent `7.4.0`)

### Master 9-Topic Registry + Dead Letter Topics

| # | Topic Name | Producer | Consumer(s) & Group | Partition Key | Reliability & Retry Mechanism |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `transaction.initiated` | `transaction-service` (Outbox) | `fraud-detection-service` (`fraud-detection-group`) | `transactionId` | Outbox 10s ack; Consumer 3 retries (`1s->2s->4s`) -> `.DLT` |
| **2** | `fraud.check.clean` | `fraud-detection-service` | `transaction-service` (`transaction-service-group`) | `transactionId` | Producer 10s ack; Consumer idempotent (`PROCESSING` check) |
| **3** | `verification.required` | `fraud-detection-service` | `transaction-service` (`transaction-service-group`) | `transactionId` | Producer 10s ack; Atomic DB `UPDATE ... WHERE status=PROCESSING` |
| **4** | `transaction.otp.generated` | `transaction-service` (`OtpService`) | `notification-service` (`notification-service-group`) | `transactionId` | Producer 10s ack; Consumer SHA-256 DB idempotency + `-dlt` |
| **5** | `transaction.completed` | `transaction-service` (Outbox) | `account-service` (`account-service-group`), `notification-service` (`concurrency="3"`) | `transactionId` | Outbox 10s ack; `AccountProcessedEvent` table + `ProcessedNotification` table |
| **6** | `fraud.detected` | `transaction-service` (Outbox) | `account-service`, `notification-service` | `senderAccountNumber` | Outbox 10s ack; `PESSIMISTIC_WRITE` account block + SHA-256 alert |
| **7** | `transaction.refunded` | `transaction-service` (Outbox) | `notification-service` | `transactionId` | Outbox 10s ack; SHA-256 alert + `-dlt` |
| **8** | `payment.completed` | `payment-service` (Outbox) | `notification-service` | `paymentId` | Outbox 10s ack; SHA-256 alert + `-dlt` |
| **9** | `payment.failed` | `payment-service` (Outbox) | `notification-service` + `NotificationRecoveryController` | `paymentId` / `eventId` | Outbox 10s ack; `-dlt` + manual reprocess endpoint |

### Dead Letter Topic (DLT) Naming & Error Handling
- **`fraud-detection-service` (`FraudKafkaConfig`):**
  - `ExponentialBackOffWithMaxRetries(3)` (`initialInterval=1000ms`, `multiplier=2.0`, `maxInterval=10000ms`).
  - `DeadLetterPublishingRecoverer` routes failed records to **`<original-topic>.DLT`**.
  - `InvalidFraudCheckRequestException` is marked non-retryable (goes straight to `.DLT`).
- **`notification-service` (`KafkaConsumerConfig`):**
  - `AckMode.RECORD` commits offsets per successfully processed record.
  - `ExponentialBackOffWithMaxRetries(3)` (`initialInterval=1000ms`, `multiplier=2.0`, `maxInterval=5000ms`).
  - `DeadLetterPublishingRecoverer` (`failIfSendResultIsError=true`) routes failed records to **`<original-topic>-dlt`**.
  - `IllegalArgumentException` is marked non-retryable (goes straight to `-dlt`).

---

## 2. Redis In-Memory State Engine (Port `6379`, `redis:7-alpine`)

Redis powers **6 distinct production mechanisms** across 4 microservices:

| # | Key Pattern | Service | Data Type / Command | TTL | Purpose |
| :-: | :--- | :--- | :--- | :---: | :--- |
| **1** | Spring Cloud `RedisRateLimiter` | `api-gateway` | Reactive Lua Token Bucket (`userKeyResolver` IP) | Dynamic | Rate-limits routes (`10/20` for auth/accounts/txns, `5/10` for payments). |
| **2** | `jwt:denylist:{jti}` | `auth-service` / `api-gateway` | String (`"revoked"`) | Remaining JWT TTL | Immediately invalidates logged-out JWTs before natural expiry. |
| **3** | `payload:nonce:{clientId}:{nonce}` | `api-gateway` | String (`"USED"`) via `setIfAbsent` | `600s` | Atomic replay-attack prevention in `PayloadIntegrityFilter`. |
| **4** | `fraud:velocity:{accountNumber}` | `fraud-detection-service` | Atomic `INCR` counter | `60s` | Sliding 1-minute window; flags if `count > 5`. |
| **5** | `fraud.avg_amount:{accountNumber}` | `fraud-detection-service` | `BigDecimal` String (`GET` / `SET`) | Persistent | Exponential moving average `(avg + amount)/2`; flags `> 5x` spike. |
| **6** | `verification:otp{txId}`, `verification:otp:operation:{txId}:{resend}`, `verification:attempts:{txId}`, `verification:resend-count:{txId}`, `verification:resend-cooldown:{txId}` | `transaction-service` | String + `INCR` + `setIfAbsent` | `5m` / `60s` / `30m` | Idempotent OTP generation, max `5` verification attempts, `60s` resend cooldown, max `3` resends. |
