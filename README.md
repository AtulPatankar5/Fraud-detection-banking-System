# Distributed Banking & Real-Time Fraud Detection Platform

[![Java](https://img.shields.io/badge/Java-21%20%2F%2017-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.0-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1.4-6DB33F?style=for-the-badge&logo=spring&logoColor=white)](https://spring.io/projects/spring-cloud)
[![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-7.4.0-231F20?style=for-the-badge&logo=apachekafka&logoColor=white)](https://kafka.apache.org/)
[![Redis](https://img.shields.io/badge/Redis-7--Alpine-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

> **A production-oriented, 7-microservice distributed banking platform engineered with Java 21, Spring Boot 4, Spring Cloud Gateway, Apache Kafka, Redis, and MySQL 8.** Designed around **zero-trust API security**, **Hybrid SAGA orchestration**, the **Transactional Outbox Pattern**, **pessimistic row locking**, **sub-millisecond Redis fraud scoring**, **idempotent Kafka consumers with Dead Letter Topics**, and **HMAC-verified Razorpay webhooks**.

---

## Executive Summary

Financial systems require strict balance integrity, low-latency abuse prevention, and resilient cross-service communication without blocking distributed locks (2PC). This repository implements **7 independently deployable microservices** across **5 isolated MySQL databases (`Database-per-Service`)**, orchestrated with **Docker Compose (`dev` & `prod` profiles)**:

1. **Zero-Trust Edge & Identity (`api-gateway` + `auth-service`)** — Reactive WebFlux gateway enforcing **HS256 JWT validation + Redis denylist checks** (`jwt:denylist:{jti}`), **HMAC-SHA256 payload integrity + 600s Redis nonce replay protection**, and **IP token-bucket rate limiting**, paired with an Auth Service providing **BCrypt**, **refresh-token rotation**, and **family-wide revocation on token reuse**.
2. **Race-Free Ledger & Hybrid SAGA (`account-service` + `transaction-service`)** — Synchronous OpenFeign balance reservation under **`PESSIMISTIC_WRITE` DB row locks**, atomic SQL state transitions, and the **Transactional Outbox Pattern** (`OutboxMessage` + scheduled `OutboxPublisher`) eliminating MySQL/Kafka dual-write bugs.
3. **Sub-Millisecond Fraud Engine & Hardened 2FA (`fraud-detection-service` + `transaction-service`)** — Consumes `transaction.initiated` to run **60s Redis velocity counters**, **5x exponential moving-average spike checks**, and **>90% balance drain checks**. Suspicious transfers trigger `SecureRandom` OTPs verified in constant time (`MessageDigest.isEqual`) with 5-attempt limits, 60s resend cooldowns, SAGA refunds, and account freezing.
4. **Resilient Payments & Email Alerting (`payment-service` + `notification-service`)** — Razorpay SDK `1.4.10` order creation, **raw-byte HMAC-SHA256 webhook verification**, `REQUIRES_NEW` retry accounting (max 5 attempts), Transactional Outbox (`OutboxEvent`), **SHA-256 DB notification idempotency**, real SMTP email delivery (`JavaMailSender`), and **Kafka Dead Letter Topics (`.DLT` / `-dlt`)**.
5. **Concurrent Aggregation & Async Reporting (`account-service`)** — Parallel `CompletableFuture` dashboards across MySQL + OpenFeign services and `@Async` CSV report generation with path-traversal-safe downloads.

---

## Table of Contents

- [Technology Stack & Engineering Matrix](#-technology-stack--engineering-matrix)
- [System Architecture](#-system-architecture)
- [Microservices Ecosystem (All 7 Modules)](#-microservices-ecosystem-all-7-modules)
- [End-to-End Distributed Flows](#-end-to-end-distributed-flows)
- [Kafka Topics & Redis Data Structures](#-kafka-topics--redis-data-structures)
- [Senior Engineering Decisions & Resilience Patterns](#-senior-engineering-decisions--resilience-patterns)
- [Local Setup & Execution](#-local-setup--execution)
- [API Reference](#-api-reference)
- [Interview Documentation & PDF Guide](#-interview-documentation--pdf-guide)

---

## Technology Stack & Engineering Matrix

| Category | Technology / Library | Version / Spec | Role in Platform |
| :--- | :--- | :--- | :--- |
| **Language & Runtime** | Java (`OpenJDK`) | Java `21` (6 services), Java `17` (`payment-service`) | Primary JVM application runtime |
| **Core Framework** | Spring Boot (`spring-boot-starter-parent`) | `4.0.0` | Microservice framework, DI, scheduling, async execution |
| **Reactive Edge Gateway** | Spring Cloud Gateway (`spring-cloud-starter-gateway-server-webflux`) | Spring Cloud `2025.1.4` | Non-blocking Netty/WebFlux reverse proxy & routing |
| **Security & Auth** | Spring Security + OAuth2 Resource Server + `oauth2-jose` | Spring Boot `4.0.0` | HS256 JWT minting/decoding, BCrypt, HMAC payload integrity |
| **Sync Inter-Service RPC** | Spring Cloud OpenFeign (`spring-cloud-starter-openfeign`) | `2025.1.4` / `2025.1.0` | Declarative HTTP RPC across Account, Transaction, Fraud, Notification |
| **Event Streaming & DLT** | Apache Kafka + Spring Kafka (`spring-boot-starter-kafka`) | Confluent `cp-kafka:7.4.0` + `cp-zookeeper:7.4.0` | Event bus (9 topics) with exponential-backoff retries & `.DLT`/`-dlt` |
| **In-Memory Cache & Locks** | Redis (`spring-boot-starter-data-redis` / `-reactive`) | `redis:7-alpine` (AOF enabled) | Rate limits, JWT denylist, nonces, fraud state, OTP lifecycle |
| **Relational Persistence** | MySQL + Spring Data JPA / Hibernate (`mysql-connector-j`) | MySQL `8.0` (Host `3307` -> `3306`) | 5 isolated schemas, `PESSIMISTIC_WRITE` locks, Outbox & Idempotency tables |
| **Payment Provider** | Razorpay Java SDK (`com.razorpay:razorpay-java`) | `1.4.10` | Payment order creation & HMAC-verified webhook settlement |
| **Email & Validation** | `spring-boot-starter-mail` + `spring-boot-starter-validation` | `4.0.0` | Gmail SMTP alerts (`JavaMailSender`) & Jakarta DTO validation |
| **Observability & Build** | Spring Boot Actuator + Jackson + Lombok + Maven | `4.0.0` / `mvnw` | `/actuator/*` endpoints, JSON serde, multi-module builds |
| **Containerization** | Docker & Docker Compose | Compose `3.8` (`banking-network`) | Full-stack orchestration for all 7 services + 4 infra containers |

---

## System Architecture

```mermaid
flowchart TB
    Client(["Client / React / Postman"])

    subgraph Edge["Edge & Zero-Trust Identity"]
        GW["API Gateway :8080<br/>WebFlux Proxy • HMAC PayloadIntegrityFilter<br/>JWT + Redis Denylist • IP Rate Limiter"]
        AUTH["Auth Service :8086<br/>Register / Login • HS256 JWT<br/>Refresh Rotation • Redis Denylist"]
    end

    subgraph Core["Core Banking & Payment Services"]
        ACC["Account Service :8081<br/>PESSIMISTIC_WRITE Locks • Kafka Idempotency<br/>CompletableFuture Dashboards • Async CSV"]
        TXN["Transaction Service :8082<br/>Hybrid SAGA • Transactional Outbox<br/>SecureRandom OTP + Attempts/Cooldown"]
        PAY["Payment Service :8083<br/>Razorpay 1.4.10 • HMAC Webhook Verifier<br/>REQUIRES_NEW Retry • Transactional Outbox"]
    end

    subgraph Async["Async Intelligence & Notification"]
        FRD["Fraud Detection Service :8084<br/>Velocity (60s) • 5x Moving Avg<br/>90% Balance Check • Kafka .DLT"]
        NOT["Notification Service :8085<br/>JavaMailSender SMTP • SHA-256 Idempotency<br/>-dlt & Reprocess API • Preferences"]
    end

    subgraph Infra["Infrastructure Backbone (Docker Compose)"]
        RD[("Redis 7 :6379<br/>Rate Limits • Nonces • Denylist<br/>Velocity • Moving Avg • OTP")]
        KFK[("Apache Kafka 7.4.0 :9092<br/>9 Topics + Dead Letter Topics")]
        DB[("MySQL 8.0 :3306<br/>5 Isolated Service Schemas")]
    end

    Client -->|"HTTPS + HMAC + JWT"| GW
    GW -.->|"Rate Limit / Nonce / Denylist"| RD
    GW --> AUTH
    GW --> ACC
    GW --> TXN
    GW --> PAY

    AUTH --> RD
    AUTH --- DB

    TXN -->|"Sync Feign: Account / Deduct / Credit"| ACC
    FRD -->|"Sync Feign: Balance"| ACC
    ACC -->|"Parallel Feign Dashboards"| TXN
    ACC -->|"Parallel Feign Dashboards"| NOT
    NOT -->|"Fetch Email Feign"| ACC

    TXN -->|"OutboxPublisher (5s)"| KFK
    PAY -->|"OutboxPublisher (5s)"| KFK
    FRD -->|"Publish Verdicts / .DLT"| KFK
    KFK -->|"Consume + -dlt"| NOT
    KFK -->|"Consume"| ACC
    KFK -->|"Consume"| TXN
    KFK -->|"Consume"| FRD

    FRD <--> RD
    TXN <--> RD
    ACC --- DB
    TXN --- DB
    PAY --- DB
    NOT --- DB
```

---

## Microservices Ecosystem (All 7 Modules)

| Service | Port | MySQL Schema | Implemented Responsibilities |
| :--- | :---: | :--- | :--- |
| **`api-gateway`** | `8080` | Stateless | Reactive routing (`dev`/`prod`), IP token-bucket `RedisRateLimiter`, `NimbusReactiveJwtDecoder` + Redis `jwt:denylist:{jti}` validation, and `PayloadIntegrityFilter` (HMAC-SHA256 + SHA-256 hash + 300s timestamp + 600s Redis nonce). |
| **`auth-service`** | `8086` | `e_auth_service_db` | BCrypt registration, HS256 JWT (`15m`, `jti`) + refresh token (`7d`), SHA-256 hashed refresh-token rotation with family revocation on reuse detection, and logout JWT denylist. |
| **`account-service`** | `8081` | `a_account_service_db` | 12-digit `SecureRandom` accounts (`SAVINGS` / `CURRENT`), `PESSIMISTIC_WRITE` row locking, `AccountProcessedEvent` Kafka idempotency, `CompletableFuture` parallel dashboards, and `@Async` CSV report generation/download. |
| **`transaction-service`** | `8082` | `b_transaction_service_db` | SAGA transfer coordinator, **Transactional Outbox** (`OutboxMessage` + `OutboxPublisher`), atomic conditional DB state transitions, `OtpService` (5 attempts, 60s cooldown, max 3 resends, constant-time verify), SAGA refund + account block. |
| **`fraud-detection-service`** | `8084` | Redis In-Memory | Consumes `transaction.initiated`, runs 60s velocity check (`>5`), 5x exponential moving-average spike check, and `>90%` balance check via Feign; 3x exponential backoff to `<topic>.DLT`. |
| **`payment-service`** | `8083` | `c_payment_service_db` | Razorpay order creation (`* 100` minor units), raw-byte HMAC-SHA256 webhook verification, `WebhookEvent` deduplication, scheduled retry processor (`REQUIRES_NEW`, max 5 -> `FAILED`), and **Transactional Outbox** (`OutboxEvent`). |
| **`notification-service`** | `8085` | `d_notification_service_db` | Consumes 6 Kafka topics (`transaction.completed` concurrency=3), SHA-256 claim-based DB idempotency (`ProcessedNotification`), real SMTP delivery via `JavaMailSender`, `AckMode.RECORD`, `<topic>-dlt`, preferences & reprocess API. |

---

## End-to-End Distributed Flows

### 1. Authentication, Refresh Token Rotation & Zero-Trust Gateway Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant GW as API Gateway (:8080)
    participant AUTH as Auth Service (:8086)
    participant DB as MySQL (e_auth_service_db)
    participant R as Redis (:6379)

    User->>GW: POST /api/v1/auth/register or /login (HMAC Headers)
    GW->>GW: PayloadIntegrityFilter: Verify Timestamp (300s), SHA-256 Hash & HMAC-SHA256
    GW->>R: SETNX payload:nonce:{clientId}:{nonce} (TTL 600s)
    GW->>AUTH: Forward Request
    AUTH->>DB: BCrypt Verify Password & Load AuthUser
    AUTH->>AUTH: Mint HS256 JWT (15m TTL, jti, role) + Refresh Token (7d, familyId)
    AUTH->>DB: Persist SHA-256(refreshToken)
    AUTH-->>User: {accessToken, refreshToken}

    Note over User,R: Refresh Token Rotation & Theft Detection
    User->>GW: POST /api/v1/auth/refresh
    GW->>AUTH: Forward Refresh
    AUTH->>DB: Atomic revokeToken(id)
    alt Reuse or Concurrent Replay Detected (updated != 1 or already revoked)
        AUTH->>DB: revokeAllByFamilyId(familyId)
        AUTH-->>User: 401 InvalidRefreshTokenException
    else Valid Rotation
        AUTH->>DB: Issue New Refresh Token in Same familyId
        AUTH-->>User: {newAccessToken, newRefreshToken}
    end

    Note over User,R: Logout & Immediate JWT Revocation
    User->>GW: POST /api/v1/auth/logout (Bearer JWT + RefreshToken)
    GW->>AUTH: Forward Logout
    AUTH->>R: SET jwt:denylist:{jti} = "revoked" (Remaining JWT TTL)
    AUTH->>DB: revokeAllByFamilyId(familyId)
    Note over GW,R: Future requests with revoked jti are rejected by Gateway JwtDecoder
```

### 2. Fund Transfer, Fraud Scoring, 2FA OTP & SAGA Compensation Flow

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
    GW->>R: Check Nonce, JWT Denylist & Rate Limit
    GW->>TS: Forward Transfer

    TS->>AS: Feign GET /accounts/{sender} & PUT /deduct (PESSIMISTIC_WRITE)
    AS-->>TS: 200 OK (Balance Deducted)
    TS->>TS: Save Transaction (PROCESSING) + OutboxMessage (PENDING)
    TS-->>User: 201 Created (PROCESSING)

    OB->>K: Poll Outbox (5s) -> Publish "transaction.initiated" (10s Ack)
    K->>FS: Consume "transaction.initiated"
    FS->>R: Velocity (60s INCR) & 5x Moving Avg
    FS->>AS: Feign GET /accounts/{sender}/balance

    alt Clean Transaction
        FS->>K: Publish "fraud.check.clean"
        K->>TS: Update COMPLETED + Save OutboxMessage
        OB->>K: Publish "transaction.completed"
        par Idempotent Settlement & SMTP Alerts
            K->>AS: insertIfAbsent(AccountProcessedEvent) -> Credit Receiver
        and
            K->>NS: SHA-256 Claim -> Fetch Email -> JavaMailSender
        end
    else Suspicious Activity Detected
        FS->>K: Publish "verification.required"
        K->>TS: Atomic SQL PROCESSING -> PENDING_VERIFICATION
        TS->>R: Save OTP (5m TTL), attempts=0, operationKey
        TS->>K: Publish "transaction.otp.generated"
        K->>NS: Send OTP Email

        User->>TS: POST /transactions/{txId}/verify?otp=...
        alt Valid OTP
            TS->>R: DEL otpKey & attemptsKey
            TS->>TS: Mark COMPLETED + Outbox "transaction.completed"
        else Expired or >= 5 Wrong Attempts (SAGA Compensation)
            TS->>AS: Feign PUT /accounts/{sender}/credit (Refund)
            TS->>TS: Mark FLAGGED + Outbox "transaction.refunded" (+ "fraud.detected" on 5 fails)
            opt 5 Wrong Attempts
                K->>AS: Block Compromised Account (AccountStatus.BLOCKED)
            end
        end
    end
```

---

## Kafka Topics & Redis Data Structures

### Kafka Event Registry (9 Core Topics + DLTs)

| Topic | Producer | Consumer(s) | Key | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `transaction.initiated` | `transaction-service` (Outbox) | `fraud-detection-service` | `transactionId` | Triggers 3-rule fraud scoring (`.DLT` on failure) |
| `fraud.check.clean` | `fraud-detection-service` | `transaction-service` | `transactionId` | Finalizes clean transfer |
| `verification.required` | `fraud-detection-service` | `transaction-service` | `transactionId` | Triggers atomic 2FA OTP generation |
| `transaction.otp.generated` | `transaction-service` (`OtpService`) | `notification-service` | `transactionId` | Sends 6-digit OTP email (5m TTL) |
| `transaction.completed` | `transaction-service` (Outbox) | `account-service`, `notification-service` | `transactionId` | Idempotent receiver credit & debit/credit emails |
| `fraud.detected` | `transaction-service` (Outbox) | `account-service`, `notification-service` | `senderAccountNumber` | Blocks compromised account & sends security alert |
| `transaction.refunded` | `transaction-service` (Outbox) | `notification-service` | `transactionId` | Confirms SAGA refund to sender |
| `payment.completed` | `payment-service` (Outbox) | `notification-service` | `paymentId` | Razorpay `payment.captured` confirmation email |
| `payment.failed` | `payment-service` (Outbox) | `notification-service` + Recovery API | `paymentId` | Razorpay `payment.failed` alert (`-dlt` & reprocess) |

### Redis Key Patterns (6 Mechanisms)

| Key / Mechanism | Service | TTL | Purpose |
| :--- | :--- | :---: | :--- |
| Token Bucket (`RedisRateLimiter`) | `api-gateway` | Dynamic | Per-IP rate limiting (`10/20` core, `5/10` payments) |
| `jwt:denylist:{jti}` | `auth-service` / `api-gateway` | Remaining JWT TTL | Immediate access-token revocation on logout |
| `payload:nonce:{clientId}:{nonce}` | `api-gateway` | `600s` | Atomic `setIfAbsent` replay-attack prevention |
| `fraud:velocity:{accountNumber}` | `fraud-detection-service` | `60s` | Atomic `INCR` sliding window (`> 5` flags fraud) |
| `fraud.avg_amount:{accountNumber}` | `fraud-detection-service` | Persistent | Moving average `(avg + amt)/2` (`> 5x` flags spike) |
| `verification:otp*`, `verification:attempts:*`, `verification:resend-*` | `transaction-service` | `5m` / `60s` / `30m` | OTP cache, max 5 attempts, 60s resend cooldown, max 3 resends |

---

## Senior Engineering Decisions & Resilience Patterns

- **Transactional Outbox (`transaction-service` & `payment-service`):** Guarantees atomic MySQL + Kafka event delivery without dual-write race conditions; `OutboxPublisher` polls every `5s` and blocks on `10s` Kafka broker acknowledgements.
- **Pessimistic Row Locking (`account-service`):** `SELECT ... FOR UPDATE` (`LockModeType.PESSIMISTIC_WRITE`) serializes concurrent balance mutations per account row.
- **Multi-Layer Idempotency:** Deduplicates via `AccountProcessedEvent` (`insertIfAbsent`), atomic JPQL `UPDATE ... WHERE status = PROCESSING`, SHA-256 `ProcessedNotification` claims, and `WebhookEvent.eventId` checks.
- **Isolated Retry Accounting (`Propagation.REQUIRES_NEW`):** `WebhookEventRetryService` commits failed attempt counts independently when `processWebhookEvent()` rolls back.
- **Financial Precision & Constant-Time Crypto:** `BigDecimal(15,2)` with `RoundingMode.HALF_UP` for all ledger math; `MessageDigest.isEqual()` for OTP, gateway HMAC, and Razorpay webhook signature verification.

---

## Local Setup & Execution

### 1. Run Complete Stack via Docker Compose
Provide required environment variables (`.env` or shell): `DB_PASSWORD`, `JWT_SECRET_BASE64`, `REACT_CLIENT_SECRET`, `POSTMAN_CLIENT_SECRET`, `RAZORPAY_API_KEY`, `RAZORPAY_API_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `MAIL_USERNAME`, `MAIL_PASSWORD`.
```bash
docker-compose up -d --build
docker ps
```

### 2. Or Run Infrastructure in Docker + Services Locally (`dev` profile)
```bash
docker-compose up -d redis mysql zookeeper kafka
# Run each Spring Boot module via ./mvnw spring-boot:run (with SPRING_PROFILES_ACTIVE=dev)
```

---

## API Reference

All client requests route through the **API Gateway** (`http://localhost:8080`). Protected endpoints require `Authorization: Bearer <jwt>` plus HMAC headers (`X-Client-Id`, `X-Timestamp`, `X-Nonce`, `X-Content-Hash`, `X-Signature`) when `security.payload.enabled=true`.

| Service | Method | Endpoint | Description |
| :--- | :---: | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/register` / `login` / `refresh` / `logout` | Identity lifecycle, JWT + Refresh Token rotation & logout denylist |
| **Account** | `POST` / `GET` | `/api/v1/accounts/create` / `/{acc}` / `/{acc}/balance` | Account onboarding (12-digit ID) & balance queries |
| **Account** | `GET` | `/api/v1/accounts/dashboard/summary` / `/{acc}/dashboard` | Parallel `CompletableFuture` dashboard aggregations |
| **Account** | `POST` / `GET` | `/api/v1/accounts/reports` / `/{id}` / `/{id}/download` | Async CSV report generation & path-safe download |
| **Transaction** | `POST` | `/api/v1/transactions/transfer` | Initiate Hybrid SAGA fund transfer |
| **Transaction** | `GET` | `/api/v1/transactions/{id}` / `/account/{acc}/history` | Retrieve transaction status & sender history |
| **Transaction** | `POST` | `/api/v1/transactions/{id}/verify?otp=...` & `/resend-otp` | Constant-time 2FA OTP verification & cooldown-guarded resend |
| **Payment** | `POST` | `/api/v1/payments/create-order` / `/webhook` | Razorpay order creation & HMAC-verified webhook ingestion |
| **Notification** | `GET` / `POST` | `/api/v1/notifications/preferences` / `/reprocess/payment-failed` | User notification preferences & DLT recovery |

---

## Interview Documentation & PDF Guide

Comprehensive study notes, visual diagrams, PowerPoint deck, and printable PDF interview guide live in [`interview-notes/`](interview-notes/):

- **[`Banking_System_Complete_Interview_Documentation.pdf`](interview-notes/Banking_System_Complete_Interview_Documentation.pdf)** — Complete interview-ready PDF guide with architecture diagrams, all flows, and Q&A
- **[`06_FINAL_PROJECT_SUMMARY.md`](interview-notes/06_FINAL_PROJECT_SUMMARY.md)** — Executive summary of all 7 modules, technologies, and flows
- **[`01_SERVICES_ARCHITECTURE.md`](interview-notes/01_SERVICES_ARCHITECTURE.md)** — Detailed module-by-module engineering breakdown
- **[`02_END_TO_END_FLOWS_WITH_DIAGRAMS.md`](interview-notes/02_END_TO_END_FLOWS_WITH_DIAGRAMS.md)** — Auth, SAGA, OTP, Webhook & Async Report sequence diagrams
- **[`03_KAFKA_AND_REDIS_DEEP_DIVE.md`](interview-notes/03_KAFKA_AND_REDIS_DEEP_DIVE.md)** — Kafka topics, `.DLT`/`-dlt` recovery & Redis key patterns
- **[`04_SAGA_TRANSACTIONS_AND_RESILIENCY.md`](interview-notes/04_SAGA_TRANSACTIONS_AND_RESILIENCY.md)** — SAGA, Transactional Outbox, Pessimistic Locking & Idempotency
- **[`05_INTERVIEW_QUESTIONS_AND_ANSWERS.md`](interview-notes/05_INTERVIEW_QUESTIONS_AND_ANSWERS.md)** — 6+ YOE interview pitch & deep-dive Q&A
- **[`Banking_System_Architecture_and_Flows.pptx`](interview-notes/Banking_System_Architecture_and_Flows.pptx)** — Widescreen presentation deck
- **[`diagrams/`](interview-notes/diagrams/)** — Figma-editable `.svg` diagrams & interactive HTML viewer
