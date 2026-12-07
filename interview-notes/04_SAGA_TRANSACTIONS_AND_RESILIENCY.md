# 04. SAGA, Transactional Outbox & Distributed Resiliency

This project avoids brittle Two-Phase Commit (2PC) distributed locks while maintaining strong financial integrity using **5 complementary resiliency patterns**.

---

## 1. Hybrid SAGA Pattern (`transaction-service` + `account-service`)
- **Forward Reservation (Synchronous OpenFeign):** `TransactionService.transfer()` synchronously calls `AccountServiceClient.deductBalance()` before recording the transaction as `PROCESSING`. This guarantees sufficient funds and `ACTIVE` account status immediately.
- **Event-Driven Progression (Kafka):** Fraud scoring, receiver crediting, and notifications run asynchronously via Kafka.
- **Compensating Transaction (`compensateTransaction`):** When an OTP expires or fails `5` verification attempts:
  1. Synchronously refunds the sender via `accountServiceClient.creditBalance(...)`.
  2. Transitions transaction status to `FLAGGED` with a timestamped `failureReason`.
  3. Persists `transaction.refunded` (and `fraud.detected` on max wrong attempts) into the Outbox.

---

## 2. Transactional Outbox Pattern (Solving the Dual-Write Problem)

Directly saving to MySQL and calling `kafkaTemplate.send()` creates a **dual-write race condition**: if the database commits but Kafka fails (or vice versa), services fall out of sync.

Both **`transaction-service`** (`OutboxMessage`) and **`payment-service`** (`OutboxEvent`) eliminate dual-writes:
1. Business entity changes (`Transaction` / `Payment` + `WebhookEvent`) and the outbox event row (`status = PENDING`) are saved in the **same local `@Transactional` MySQL ACID transaction**.
2. A background `@Scheduled(fixedDelay = 5000)` `OutboxPublisher` polls `PENDING` events, sends them to Kafka, waits up to `10s` for broker acknowledgement (`.get(10, TimeUnit.SECONDS)`), and marks them `PUBLISHED`.
3. If Kafka is temporarily down, the row stays `PENDING` with incremented `attempts` and retries automatically on the next poll.

---

## 3. Database Concurrency & Pessimistic Row Locking (`account-service`)
- `AccountRepository.findByAccountNumberForUpdate()` applies `@Lock(LockModeType.PESSIMISTIC_WRITE)` during `debitBalance`, `creditBalance`, and `blockAccount`.
- Prevents concurrent threads or overlapping SAGA transactions from causing lost balance updates on the same account row.

---

## 4. Multi-Layer Consumer Idempotency (At-Least-Once Delivery Safety)
Because Kafka guarantees at-least-once delivery, every critical consumer enforces idempotency:
- **`account-service` (`AccountService.creditBalanceForEvent`):** Calls `AccountProcessedEventRepository.insertIfAbsent(transactionId, eventId, "TRANSACTION_COMPLETED")` before crediting the receiver.
- **`transaction-service`:** Uses atomic conditional JPQL `updateToPendingVerificationIfProcessing(...)` (`WHERE id = :id AND status = 'PROCESSING'`) and checks `status != PROCESSING` in `processCleanResult()`.
- **`notification-service` (`NotificationIdempotencyService`):** Computes `SHA-256(eventId | notificationType | recipientAccount)`, atomically claims the row in `ProcessedNotification`, sends the email, and marks `SENT` (releasing the claim if SMTP fails so Kafka retries cleanly).
- **`payment-service`:** Deduplicates incoming webhooks by `x-razorpay-event-id` (`WebhookEventRepository.existsByEventId`) and guards state transitions (a `COMPLETED` payment can never transition to `FAILED`).

---

## 5. Isolated Retry Accounting (`Propagation.REQUIRES_NEW`)
In `payment-service`, `WebhookEventProcessor` delegates failure recording to `WebhookEventRetryService.recordFailure(..., exception)` annotated with `@Transactional(propagation = Propagation.REQUIRES_NEW)`. Even when `processWebhookEvent()` rolls back its transaction on failure, the incremented `attempts` counter and `lastError` commit independently—marking the webhook `FAILED` after `5` attempts.
