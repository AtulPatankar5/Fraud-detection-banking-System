# 02. End-to-End Flows & Visual Diagrams

This document details all core runtime flows verified across the 7 microservices.

---

## 1. Authentication, Token Rotation & Zero-Trust Gateway Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant GW as API Gateway (:8080)
    participant AUTH as Auth Service (:8086)
    participant DB as MySQL (e_auth_service_db)
    participant RD as Redis (:6379)

    User->>GW: POST /api/v1/auth/login (HMAC Headers + Credentials)
    GW->>GW: PayloadIntegrityFilter: Verify Timestamp, SHA-256 Body Hash & HMAC
    GW->>RD: SETNX payload:nonce:{clientId}:{nonce} (TTL 600s)
    GW->>AUTH: Forward Login
    AUTH->>DB: Verify BCrypt Password
    AUTH->>AUTH: Mint HS256 JWT (15m TTL, jti) + Refresh Token (7d, familyId)
    AUTH->>DB: Save SHA-256(refreshToken)
    AUTH-->>User: {accessToken, refreshToken}

    Note over User,RD: Token Refresh with Reuse Detection
    User->>GW: POST /api/v1/auth/refresh
    GW->>AUTH: Forward Refresh
    AUTH->>DB: Atomically revoke old token (revokeToken == 1?)
    alt Token Already Revoked (Theft/Reuse Detected)
        AUTH->>DB: revokeAllByFamilyId(familyId)
        AUTH-->>User: 401 InvalidRefreshTokenException
    else Valid Rotation
        AUTH->>DB: Issue new RefreshToken in same familyId
        AUTH-->>User: {newAccessToken, newRefreshToken}
    end

    Note over User,RD: Logout & Immediate Revocation
    User->>GW: POST /api/v1/auth/logout (Bearer JWT + RefreshToken)
    GW->>AUTH: Forward Logout
    AUTH->>RD: SET jwt:denylist:{jti} = "revoked" (Remaining JWT TTL)
    AUTH->>DB: revokeAllByFamilyId(familyId)
    Note over GW,RD: Future API calls with revoked JWT fail at Gateway JwtDecoder!
```

---

## 2. Transaction State Machine

```mermaid
stateDiagram-v2
    [*] --> PROCESSING: POST /api/v1/transactions/transfer<br/>(Feign PUT /deduct + Outbox 'transaction.initiated')

    PROCESSING --> COMPLETED: Kafka 'fraud.check.clean'<br/>(Outbox 'transaction.completed')

    PROCESSING --> PENDING_VERIFICATION: Kafka 'verification.required'<br/>(Atomic DB update + OTP cached in Redis 5m TTL)

    PENDING_VERIFICATION --> COMPLETED: POST /verify (Valid 6-digit OTP)<br/>(Outbox 'transaction.completed')

    PENDING_VERIFICATION --> FLAGGED: POST /verify (Expired OTP)<br/>(SAGA Refund via Feign + Outbox 'transaction.refunded')

    PENDING_VERIFICATION --> FLAGGED: POST /verify (5 Wrong Attempts)<br/>(Outbox 'fraud.detected' + SAGA Refund + Account BLOCKED)

    COMPLETED --> [*]
    FLAGGED --> [*]
```

---

## 3. Happy Path Fund Transfer (Hybrid SAGA + Outbox)

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant GW as API Gateway (:8080)
    participant TS as Transaction Svc (:8082)
    participant AS as Account Svc (:8081)
    participant OB as OutboxPublisher
    participant K as Kafka (:9092)
    participant FS as Fraud Svc (:8084)
    participant R as Redis (:6379)
    participant NS as Notification Svc (:8085)

    User->>GW: POST /api/v1/transactions/transfer (JWT + HMAC)
    GW->>R: Verify Nonce, JWT Denylist & Rate Limit
    GW->>TS: Forward Transfer

    TS->>AS: Feign GET /accounts/{sender} (Validate Email)
    TS->>AS: Feign PUT /accounts/{sender}/deduct (PESSIMISTIC_WRITE Lock)
    AS-->>TS: 200 OK (Sender Debited)
    TS->>TS: Save Transaction (PROCESSING) + OutboxMessage (PENDING)
    TS-->>User: 201 Created (PROCESSING)

    OB->>K: Poll Outbox (5s) -> Send 'transaction.initiated' (10s Ack)
    K->>FS: Consume 'transaction.initiated'
    FS->>R: Velocity Check (INCR 60s) & Moving Avg Check
    FS->>AS: Feign GET /accounts/{sender}/balance
    AS-->>FS: Current Balance (<= 90% Check OK)
    FS->>K: Publish 'fraud.check.clean'

    K->>TS: Consume 'fraud.check.clean'
    TS->>TS: Idempotency Check (PROCESSING?) -> Mark COMPLETED + Save Outbox
    OB->>K: Publish 'transaction.completed' (with stable eventId)

    par Credit Receiver (Idempotent)
        K->>AS: Consume -> insertIfAbsent(AccountProcessedEvent) -> Credit Receiver
    and Email Receipts (Idempotent + Concurrency 3)
        K->>NS: Consume -> SHA-256 Claim -> Feign Account Email -> JavaMailSender
    end
```

---

## 4. Suspicious Transaction: OTP Challenge, Resend & SAGA Compensation

```mermaid
sequenceDiagram
    autonumber
    actor User as Client / Attacker
    participant TS as Transaction Svc (:8082)
    participant R as Redis (:6379)
    participant AS as Account Svc (:8081)
    participant K as Kafka (:9092)
    participant NS as Notification Svc (:8085)

    K->>TS: Consume 'verification.required'
    TS->>TS: Atomic SQL UPDATE PROCESSING -> PENDING_VERIFICATION
    TS->>R: OtpService: Store operationKey, active OTP (5m TTL), attempts=0
    TS->>K: Publish 'transaction.otp.generated' (10s Ack)
    K->>NS: Send Verification Email with 6-digit OTP

    opt User Requests Resend (POST /{txId}/resend-otp)
        User->>TS: POST /resend-otp
        TS->>R: SETNX cooldown (60s) & INCR resend-count (max 3 in 30m)
        TS->>K: Publish new 'transaction.otp.generated'
    end

    User->>TS: POST /api/v1/transactions/{txId}/verify?otp=XXXXXX
    TS->>R: GET verification:otp{txId}

    alt OTP Expired (storedOtp == null)
        TS->>AS: Feign PUT /credit (SAGA Refund to Sender)
        TS->>TS: Mark FLAGGED + Outbox 'transaction.refunded'
    else OTP Mismatch (MessageDigest.isEqual == false)
        TS->>R: INCR verification:attempts:{txId}
        alt attempts < 5
            TS-->>User: 400 Invalid OTP
        else attempts >= 5 (Brute-Force Threshold)
            TS->>R: DEL otpKey & attemptsKey
            TS->>TS: Outbox 'fraud.detected' + Feign PUT /credit (Refund) + FLAGGED + Outbox 'transaction.refunded'
            K->>AS: Consume 'fraud.detected' -> Set AccountStatus = BLOCKED
            K->>NS: Send Security Block & Refund Emails
        end
    else OTP Matched
        TS->>R: DEL otpKey & attemptsKey
        TS->>TS: Mark COMPLETED + Outbox 'transaction.completed'
    end
```

---

## 5. Payment Gateway Flow (Razorpay + HMAC Webhook + Retry + Outbox)

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant PS as Payment Svc (:8083)
    participant RZP as Razorpay API
    participant WEP as WebhookEventProcessor (5s)
    participant OB as OutboxPublisher (5s)
    participant K as Kafka (:9092)
    participant NS as Notification Svc (:8085)

    User->>PS: POST /api/v1/payments/create-order
    PS->>RZP: RazorpayClient.orders.create(amount * 100, "USD")
    RZP-->>PS: Return order_id
    PS->>PS: Save Payment (CREATED)
    PS-->>User: {paymentId, orderId, keyId}

    Note over RZP,PS: Asynchronous Razorpay Webhook Callback
    RZP->>PS: POST /api/v1/payments/webhook (rawBody, X-Razorpay-Signature, x-razorpay-event-id)
    PS->>PS: WebhookSignatureVerifier: HmacSHA256 + MessageDigest.isEqual
    PS->>PS: Deduplicate by eventId -> Save WebhookEvent (RECEIVED)
    PS-->>RZP: 200 OK ("Webhook accepted for processing")

    WEP->>PS: Poll RECEIVED webhooks -> processWebhookEvent()
    alt Processing Fails
        WEP->>PS: WebhookEventRetryService (REQUIRES_NEW): attempts++ (max 5 -> FAILED)
    else Processing Succeeds
        PS->>PS: Update Payment (COMPLETED/FAILED) + Save OutboxEvent + Mark Webhook PROCESSED
        OB->>K: Publish 'payment.completed' / 'payment.failed'
        K->>NS: Send Receipt / Failure Email (SHA-256 Idempotent)
    end
```

---

## 6. Account Service Parallel Dashboards & Async CSV Reports

```mermaid
flowchart LR
    subgraph Dashboard["CompletableFuture Parallel Aggregation (dashboardExecutor: core=3)"]
        D1["GET /dashboard/summary"] --> F1["count()"]
        D1 --> F2["countByStatus(ACTIVE)"]
        D1 --> F3["getTotalBalance()"]
        F1 & F2 & F3 --> J1["CompletableFuture.allOf().join()"]

        D2["GET /{acc}/dashboard"] --> A1["getAccount()"]
        D2 --> T1["Feign: TransactionHistory"]
        A1 & T1 --> J2["thenCombine()"]

        D3["GET /{acc}/notification-dashboard"] --> A2["getAccount()"]
        A2 -->|"thenCompose()"| N1["Feign: NotificationPreferences"]
    end

    subgraph Reports["@Async CSV Report Pipeline (reportTaskExecutor: core=2, max=5)"]
        R1["POST /reports?requestedBy=..."] --> R2["Save AccountReport (PENDING)"]
        R2 --> R3["@Async ReportGenerationWorker"]
        R3 --> R4["Write generated-reports/account-report-{id}.csv"]
        R4 --> R5["Status = COMPLETED -> GET /reports/{id}/download"]
    end
```
