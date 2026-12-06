# Distributed Banking & Real-Time Fraud Detection Platform

[![Java](https://img.shields.io/badge/Java-21%20%2F%2017-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.0-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1.4-6DB33F?style=for-the-badge&logo=spring&logoColor=white)](https://spring.io/projects/spring-cloud)
[![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-7.4.0-231F20?style=for-the-badge&logo=apachekafka&logoColor=white)](https://kafka.apache.org/)
[![Redis](https://img.shields.io/badge/Redis-In--Memory-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

> **An event-driven, fault-tolerant banking microservices platform built with Java 21, Spring Boot 4, Spring Cloud Gateway, Apache Kafka, Redis, and MySQL.** Designed to demonstrate production-grade distributed systems patterns—including **Hybrid SAGA orchestration**, **sub-millisecond Redis fraud scoring**, **two-factor OTP verification with automated compensation**, **distributed token-bucket rate limiting**, and **external payment gateway webhook ingestion**.

---

## Executive Summary

Modern financial platforms cannot rely on monolithic ACID transactions or blocking Two-Phase Commit (2PC) protocols across independent services without sacrificing availability and throughput. This project implements a **6-microservice distributed banking architecture** structured around the **Database-per-Service** pattern, combining:

1. **Synchronous Invariant Enforcement (OpenFeign)** — Immediate balance validation and fund reservation (`PUT /deduct`) before accepting a transfer into the asynchronous pipeline.
2. **Asynchronous Event Choreography (Apache Kafka)** — Non-blocking fraud evaluation, receiver settlement, account freezing, and omnichannel notification across **9 domain event topics**.
3. **Sub-Millisecond Stateful Analytics (Redis)** — Distributed API Gateway token-bucket rate limiting, 60-second sliding-window velocity checks, exponential moving-average anomaly detection, and TTL-managed OTP verification tokens.
4. **SAGA Compensation & Idempotency** — Automated refund execution (`PUT /credit`), transaction flagging, and security-driven account blocking when fraud is confirmed or OTP challenges fail/expire, guarded by state-machine idempotency checks.
5. **External Payment Rail Integration (Razorpay SDK)** — Order lifecycle management and asynchronous webhook processing (`payment.captured` / `payment.failed`).

---

## Table of Contents

- [Technology Stack & Engineering Matrix](#-technology-stack--engineering-matrix)
- [System Architecture](#-system-architecture)
- [What Was Built — Service-by-Service Summary](#-what-was-built--service-by-service-summary)
- [End-to-End Distributed Flows](#-end-to-end-distributed-flows)
- [Kafka Event Contracts & Redis Data Structures](#-kafka-event-contracts--redis-data-structures)
- [Senior Engineering Decisions & Trade-Offs](#-senior-engineering-decisions--trade-offs)
- [Local Setup & Execution](#-local-setup--execution)
- [API Reference](#-api-reference)
- [Architecture Decks & Deep-Dive Notes](#-architecture-decks--deep-dive-notes)

---

## Technology Stack & Engineering Matrix

Every component and library used across the 6 services (`pom.xml` & `docker-compose.yaml`):

| Category | Technology / Library | Version / Spec | Role in Platform |
| :--- | :--- | :--- | :--- |
| **Language & Runtime** | Java (`OpenJDK`) | Java `21` (Core Services), Java `17` (`payment-service`) | Core application runtime with modern JVM performance |
| **Core Framework** | Spring Boot (`spring-boot-starter-parent`) | `4.0.0` | Microservice scaffolding, auto-configuration, DI, and lifecycle |
| **Edge & Reactive Gateway** | Spring Cloud Gateway (`spring-cloud-starter-gateway-server-webflux`) | Spring Cloud `2025.1.4` | Non-blocking Netty/WebFlux reverse proxy & route predicates |
| **Edge Security (Scaffolded)** | Spring Security + OAuth2 Resource Server | Spring Boot `4.0.0` | Gateway security dependencies (`spring-boot-starter-security`, `oauth2-resource-server`) |
| **Inter-Service Sync RPC** | Spring Cloud OpenFeign (`spring-cloud-starter-openfeign`) | `2025.1.4` / `2025.1.0` | Declarative HTTP clients for balance checks, deductions, and SAGA refunds |
| **Event Streaming Broker** | Apache Kafka + Spring Kafka (`spring-boot-starter-kafka`) | Confluent `cp-kafka:7.4.0` + `cp-zookeeper:7.4.0` | Asynchronous decoupled event bus across 9 banking & payment topics |
| **In-Memory Data Store** | Redis (`spring-boot-starter-data-redis` / `-reactive`) | `redis:latest` (Port `6379`) | Distributed rate limiting, velocity windows, moving averages, OTP TTL cache |
| **Relational Persistence** | MySQL + Spring Data JPA / Hibernate (`mysql-connector-j`) | MySQL `8.0` (Port `3306`) | Isolated schemas per bounded context (`BigDecimal(15,2)` financial precision) |
| **Payment Gateway** | Razorpay Java SDK (`com.razorpay:razorpay-java`) | `1.4.10` | External order creation and payment webhook settlement |
| **Observability** | Spring Boot Actuator (`spring-boot-starter-actuator`) | `4.0.0` | Health, info, and gateway route inspection endpoints (`/actuator/*`) |
| **Validation & Serialization** | Jakarta Bean Validation + Jackson (`jackson-databind`) | `4.0.0` | DTO constraint enforcement (`@Valid`, `@Positive`, `@Email`) & JSON serde |
| **Notifications / Mail** | Spring Boot Mail (`spring-boot-starter-mail`) | `4.0.0` | Mail starter integration configured alongside event-driven alert consumers |
| **Developer Productivity** | Project Lombok + Apache Maven | Maven Wrapper (`mvnw`) | Boilerplate elimination & reproducible multi-service builds |
| **Infrastructure** | Docker & Docker Compose | Compose `3.8` | Containerized Kafka, Zookeeper, Redis, and MySQL networking (`banking-network`) |

---

## System Architecture

```mermaid
flowchart TB
    Client(["Client / Web / Mobile"])

    subgraph Edge["Edge Layer (Reactive WebFlux)"]
        GW["API Gateway :8080<br/>Spring Cloud Gateway + Redis Rate Limiter"]
    end

    subgraph Core["Core Banking & Payment Services"]
        ACC["Account Service :8081<br/>Balances, Deduct/Credit, Account Freeze"]
        TXN["Transaction Service :8082<br/>SAGA Orchestrator, OTP Challenge & Verify"]
        PAY["Payment Service :8083<br/>Razorpay Orders & Webhooks"]
    end

    subgraph Async["Async Intelligence & Notification"]
        FRD["Fraud Detection Service :8084<br/>Velocity, Moving Avg & Balance Ratio"]
        NOT["Notification Service :8085<br/>Debit/Credit, OTP, Fraud & Refund Alerts"]
    end

    subgraph Infra["Infrastructure Backbone"]
        RD[("Redis :6379<br/>Rate Limits • Fraud State • OTP TTL")]
        KFK[("Apache Kafka :9092<br/>9 Domain Event Topics")]
        DB[("MySQL 8.0 :3306<br/>3 Isolated Service Schemas")]
    end

    Client -->|"REST / HTTPS"| GW
    GW -.->|"Token Bucket Check"| RD
    GW -->|"Rate-Limited Proxy"| ACC
    GW -->|"Rate-Limited Proxy"| TXN
    GW -->|"Rate-Limited Proxy"| PAY

    TXN -->|"1. Sync Feign: Deduct / Compensate"| ACC
    FRD -->|"Sync Feign: Balance Check"| ACC

    TXN -->|"2. Publish Events"| KFK
    FRD -->|"Publish Verdicts"| KFK
    PAY -->|"Publish Payment Events"| KFK

    KFK -->|"Consume Initiated"| FRD
    KFK -->|"Consume Verdicts"| TXN
    KFK -->|"Consume Completed / Fraud"| ACC
    KFK -->|"Consume All Alert Topics"| NOT

    FRD <-->|"Velocity & Moving Avg"| RD
    TXN <-->|"OTP Store (5m TTL)"| RD

    ACC --- DB
    TXN --- DB
    PAY --- DB
```

---

## What Was Built — Service-by-Service Summary

### 1. `api-gateway` (Port `8080`)
- **Non-Blocking Edge Routing:** Built on reactive WebFlux (`spring-cloud-starter-gateway-server-webflux`), routing `/api/v1/accounts/**`, `/api/v1/transactions/**`, and `/api/v1/payments/**` to downstream services.
- **Distributed Rate Limiting:** Implemented `RateLimiterConfig` (`KeyResolver` resolving client host IP) backed by Redis `RequestRateLimiter`:
  - Accounts & Transactions: `replenishRate: 10/s`, `burstCapacity: 20`.
  - Payments: `replenishRate: 5/s`, `burstCapacity: 10`.
- **Observability:** Exposes `/actuator/health`, `/actuator/info`, and read-only `/actuator/gateway`.

### 2. `account-service` (Port `8081` | DB: `a_account_service_db`)
- **Account Onboarding & Lifecycle:** Generates cryptographically random, unique 12-digit account numbers via `SecureRandom`, assigns account types (`SAVINGS` with `100,000` daily limit; `CURRENT` with `500,000` daily limit), and manages `ACTIVE` / `BLOCKED` statuses.
- **SAGA Execution Endpoints:**
  - `PUT /api/v1/accounts/{accountNumber}/deduct` — Validates `ACTIVE` status and sufficient balance before debiting.
  - `PUT /api/v1/accounts/{accountNumber}/credit` — Used both for receiver settlement and SAGA compensating refunds.
  - `PUT /api/v1/accounts/{accountNumber}/block` — Freezes compromised accounts.
- **Kafka Consumers (`AccountEventConsumer`):** Subscribes to `transaction.completed` (credits receiver) and `fraud.detected` (blocks flagged sender account).

### 3. `transaction-service` (Port `8082` | DB: `b_transaction_service_db`)
- **SAGA Coordinator (`TransactionService`):** Manages the full transaction state machine (`PENDING` → `PROCESSING` → `PENDING_VERIFICATION` → `COMPLETED` / `FLAGGED` / `FAILED`).
- **Step 1 & 2 Execution:** Synchronously reserves sender funds via `AccountServiceClient` (OpenFeign), persists the `PROCESSING` record with a UUID reference number, and publishes `TransactionInitiatedEvent` to Kafka.
- **2FA OTP Challenge & Compensation (`TransactionEventConsumer` & `verifyOtp`):**
  - On `verification.required`: generates a 6-digit OTP, caches it in Redis (`verification:otp{transactionId}`) with a **5-minute TTL**, transitions status to `PENDING_VERIFICATION`, and emits `transaction.otp.generated`.
  - On `POST /{transactionId}/verify?otp=...`:
    - **Valid OTP:** Deletes OTP key (anti-replay), marks `COMPLETED`, emits `transaction.completed`.
    - **Expired OTP (`null`):** Executes SAGA compensation (`creditBalance` refund), marks `FLAGGED`, emits `transaction.refunded`.
    - **Wrong OTP:** Deletes OTP key, emits `fraud.detected` (triggering account block), refunds sender via SAGA compensation, marks `FLAGGED`, emits `transaction.refunded`.
- **Idempotency Guards:** Enforces `transaction.getStatus() == TransactionStatus.PROCESSING` checks before completing clean transactions or generating OTPs, protecting against duplicate Kafka deliveries.

### 4. `fraud-detection-service` (Port `8084` | Redis State Engine)
- **Event-Driven Scoring (`FraudDetectionEventConsumer` & `FraudDetectionService`):** Consumes `transaction.initiated` (`groupId = "fraud-detection-group"`) and evaluates 3 configurable real-time rules:
  1. **Velocity Check (`isVelocityExceeded`):** Atomic Redis `INCR` on `fraud:velocity:{accountNumber}` with a `60s` expiry window; flags if count exceeds `fraud.max-transaction-per-minute` (`5`).
  2. **Spending Anomaly (`isAmountSuspicious`):** Maintains a running baseline in Redis (`fraud.avg_amount:{accountNumber}`), flags transactions exceeding `5x` (`fraud.suspicious-amount-multiplier`) the baseline, and updates the moving average using `BigDecimal` (`RoundingMode.HALF_UP`).
  3. **Balance Ratio Drain (`isBalanceCheckFailed`):** Queries live balance via OpenFeign (`AccountServiceClient.getBalance`) and flags transfers exceeding `90%` (`fraud.max-balance-percentage: 0.90`) of available balance.
- **Verdict Emission:** Publishes either `fraud.check.clean` or `verification.required` back to Kafka.

### 5. `payment-service` (Port `8083` | DB: `c_payment_service_db`)
- **Razorpay Order Creation (`PaymentService`):** Integrates `RazorpayClient` (`1.4.10`), converts decimal amounts to minor units (`* 100`), creates gateway orders, and persists `Payment` records (`CREATED`).
- **Asynchronous Webhook Processing (`POST /api/v1/payments/webhook`):** Processes `payment.captured` and `payment.failed` Razorpay events, updates payment records (`COMPLETED` / `FAILED`), and emits `payment.completed` or `payment.failed` to Kafka. Includes CORS configuration (`corsConfig`).

### 6. `notification-service` (Port `8085` | Pure Event Consumer)
- **Unified Alert Hub (`NotificationService`):** Completely decoupled Kafka listener consuming **6 topics** (`transaction.otp.generated`, `transaction.completed`, `fraud.detected`, `transaction.refunded`, `payment.completed`, `payment.failed`) to dispatch structured alerts (OTP challenges, debit/credit alerts, account freeze warnings, refund confirmations, and Razorpay receipts).

---

## End-to-End Distributed Flows

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant GW as API Gateway (:8080)
    participant TS as Transaction Svc (:8082)
    participant AS as Account Svc (:8081)
    participant K as Kafka (:9092)
    participant FS as Fraud Svc (:8084)
    participant R as Redis (:6379)
    participant NS as Notification Svc (:8085)

    User->>GW: POST /api/v1/transactions/transfer
    GW->>R: Check IP Token Bucket Rate Limit
    R-->>GW: Allowed
    GW->>TS: Forward Transfer Request

    Note over TS,AS: SAGA Step 1 - Synchronous Fund Reservation
    TS->>AS: Feign PUT /accounts/{sender}/deduct
    AS-->>TS: 200 OK (Balance Deducted)
    TS->>TS: Save Transaction (PROCESSING)

    Note over TS,K: SAGA Step 2 - Asynchronous Fraud Pipeline
    TS->>K: Publish "transaction.initiated"
    TS-->>User: 201 Created (PROCESSING)

    K->>FS: Consume "transaction.initiated"
    FS->>R: Check Velocity (60s) & Moving Avg
    FS->>AS: Feign GET /accounts/{sender}/balance
    AS-->>FS: Current Balance

    alt Clean Transaction
        FS->>K: Publish "fraud.check.clean"
        K->>TS: Consume & Verify Status == PROCESSING
        TS->>TS: Update Status = COMPLETED
        TS->>K: Publish "transaction.completed"
        par Settlement & Notification
            K->>AS: Credit Receiver Account
        and
            K->>NS: Send Debit & Credit Alerts
        end
    else Suspicious Activity Detected
        FS->>K: Publish "verification.required"
        K->>TS: Generate 6-digit OTP
        TS->>R: SET verification:otp{txId} (TTL 5m)
        TS->>K: Publish "transaction.otp.generated"
        K->>NS: Send OTP Challenge Alert

        User->>TS: POST /transactions/{txId}/verify?otp=...
        alt Valid OTP
            TS->>R: GET & DEL OTP Key
            TS->>TS: Mark COMPLETED & Publish "transaction.completed"
        else Wrong or Expired OTP (SAGA Compensation)
            TS->>AS: Feign PUT /accounts/{sender}/credit (Refund)
            TS->>TS: Mark FLAGGED + Emit "transaction.refunded"
            opt Wrong OTP Entered
                TS->>K: Publish "fraud.detected"
                K->>AS: Freeze Account (Status = BLOCKED)
            end
        end
    end
```

---

## Kafka Event Contracts & Redis Data Structures

### Kafka Event Registry (9 Topics)

| Topic | Producer | Consumer Group(s) | Partition Key | Trigger / Business Meaning |
| :--- | :--- | :--- | :--- | :--- |
| `transaction.initiated` | `transaction-service` | `fraud-detection-group` | `transactionId` | New transfer enters fraud scoring pipeline |
| `fraud.check.clean` | `fraud-detection-service` | `transaction-service-group` | `transactionId` | All 3 fraud rules passed; finalize settlement |
| `verification.required` | `fraud-detection-service` | `transaction-service-group` | `transactionId` | Anomaly detected; trigger 2FA OTP challenge |
| `transaction.otp.generated` | `transaction-service` | `notification-service-group` | `transactionId` | Dispatch 6-digit OTP & fraud reason to user |
| `transaction.completed` | `transaction-service` | `account-service-group`, `notification-service-group` | `transactionId` | Credit receiver balance & send debit/credit alerts |
| `fraud.detected` | `transaction-service` | `account-service-group`, `notification-service-group` | `senderAccountNumber` | Freeze compromised account (`BLOCKED`) & alert user |
| `transaction.refunded` | `transaction-service` | `notification-service-group` | `transactionId` | Notify sender that SAGA refund succeeded |
| `payment.completed` | `payment-service` | `notification-service-group` | `paymentId` | Razorpay `payment.captured` webhook confirmed |
| `payment.failed` | `payment-service` | `notification-service-group` | `paymentId` | Razorpay `payment.failed` webhook received |

### Redis In-Memory State Patterns

| Pattern / Key | Mechanism | TTL | Service | Purpose |
| :--- | :--- | :---: | :--- | :--- |
| Gateway Token Bucket | Spring Cloud `RedisRateLimiter` (Lua) | Dynamic | `api-gateway` | Per-IP burst & replenish rate protection |
| `fraud:velocity:{accountNumber}` | Atomic `INCR` + `EXPIRE` on first hit | `60s` | `fraud-detection-service` | Sliding 1-minute high-frequency transfer detection |
| `fraud.avg_amount:{accountNumber}` | `GET` / `SET` `BigDecimal` moving avg | Persistent | `fraud-detection-service` | Detects spending spikes `> 5x` baseline average |
| `verification:otp{transactionId}` | `SET` with expiry + `DEL` on read | `5m` | `transaction-service` | Single-use OTP challenge with anti-replay eviction |

---

## Senior Engineering Decisions & Trade-Offs

As a distributed systems architecture, several intentional design choices balance consistency, latency, and operational simplicity—alongside clear paths for production hardening:

- **Hybrid SAGA over 2PC:** Synchronously locking sender liquidity upfront via OpenFeign eliminates double-spend races before Kafka ingestion, while keeping downstream settlement, fraud analysis, and notifications non-blocking and eventually consistent.
- **Exact Financial Arithmetic:** All monetary columns (`precision = 15, scale = 2`), thresholds, and moving-average calculations use `BigDecimal` with `RoundingMode.HALF_UP` to eliminate IEEE-754 floating-point drift.
- **Consumer Group Fan-Out & Key Partitioning:** Independent consumer groups (`account-service-group`, `notification-service-group`) process `transaction.completed` and `fraud.detected` independently without contention, while entity-level partition keys (`transactionId`, `senderAccountNumber`) preserve ordering per partition.
- **Single-Use OTP & Instant Account Freeze:** Verifying a mismatched OTP deletes the Redis token immediately (preventing brute-force retries), compensates the sender's balance, and propagates `fraud.detected` to block the account.
- **Production Hardening Roadmap:**
  - *Dual-Write Atomicity:* Introduce the **Transactional Outbox Pattern** (MySQL outbox table + Debezium CDC) so DB commits and Kafka event publication are atomically coupled.
  - *Gateway Auth & Webhook Verification:* Wire the JWT/OAuth2 resource server security filter chain in `api-gateway` and verify Razorpay `X-Razorpay-Signature` HMAC headers using `razorpay.webhook-secret`.
  - *Resilience & Observability:* Add Resilience4j circuit breakers on Feign clients, Dead Letter Queues (`.DLT`) for failed Kafka consumers, and distributed tracing (Micrometer + OpenTelemetry).

---

## Local Setup & Execution

### 1. Prerequisites
- **Java 21 JDK** (Java 17+ compatible for `payment-service`)
- **Docker & Docker Compose**
- **Apache Maven** (or included `./mvnw` wrappers)

### 2. Start Core Infrastructure (Kafka, Zookeeper, Redis, MySQL)
```bash
docker-compose up -d
docker ps
```

### 3. Configure Environment Variables (Payment Service)
Set your Razorpay test credentials before starting `payment-service`:
```bash
export RAZORPAY_API_KEY=your_razorpay_key_id
export RAZORPAY_API_SECRET=your_razorpay_key_secret
```
*(On Windows PowerShell, use `$env:RAZORPAY_API_KEY="..."` and `$env:RAZORPAY_API_SECRET="..."`.)*

### 4. Run Microservices (Separate Terminals)
```bash
# Terminal 1: Account Service (:8081)
cd account-service/account-service && ./mvnw spring-boot:run

# Terminal 2: Transaction Service (:8082)
cd transaction-service/transaction-service && ./mvnw spring-boot:run

# Terminal 3: Payment Service (:8083)
cd payment-service/payment-service && ./mvnw spring-boot:run

# Terminal 4: Fraud Detection Service (:8084)
cd fraud-detection-service/fraud-detection-service && ./mvnw spring-boot:run

# Terminal 5: Notification Service (:8085)
cd notification-service/notification-service && ./mvnw spring-boot:run

# Terminal 6: API Gateway (:8080)
cd api-gateway/api-gateway && ./mvnw spring-boot:run
```

---

## API Reference

All client traffic enters through the **API Gateway** at `http://localhost:8080`.

| Service | Method | Endpoint | Description |
| :--- | :---: | :--- | :--- |
| **Account** | `POST` | `/api/v1/accounts/create` | Create account (generates 12-digit number & limits) |
| **Account** | `GET` | `/api/v1/accounts/{accountNumber}` | Fetch account profile & status |
| **Account** | `GET` | `/api/v1/accounts/{accountNumber}/balance` | Query current liquid balance |
| **Account** | `PUT` | `/api/v1/accounts/{accountNumber}/block` | Freeze account (`BLOCKED`) |
| **Transaction** | `POST` | `/api/v1/transactions/transfer` | Initiate SAGA fund transfer |
| **Transaction** | `GET` | `/api/v1/transactions/{transactionId}` | Get transaction status & failure reason |
| **Transaction** | `GET` | `/api/v1/transactions/account/{accountNumber}` | Retrieve sender transaction history |
| **Transaction** | `POST` | `/api/v1/transactions/{transactionId}/verify?otp=...` | Verify 2FA OTP for flagged transfer |
| **Payment** | `POST` | `/api/v1/payments/create-order` | Create Razorpay checkout order |
| **Payment** | `POST` | `/api/v1/payments/webhook` | Ingest Razorpay `payment.captured` / `failed` webhook |

<details>
<summary><strong>Sample cURL Walkthrough (Create Account → Transfer → Verify OTP)</strong></summary>

```bash
# 1. Create Sender & Receiver Accounts
curl -X POST http://localhost:8080/api/v1/accounts/create \
  -H "Content-Type: application/json" \
  -d '{
    "accountHolderName": "Alex Morgan",
    "email": "alex@example.com",
    "phone": "+1234567890",
    "accountType": "SAVINGS",
    "initialDeposit": 50000.00
  }'

# 2. Initiate Fund Transfer
curl -X POST http://localhost:8080/api/v1/transactions/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "senderAccountNumber": "000184920491",
    "receiverAccountNumber": "000839201948",
    "amount": 2500.00,
    "email": "alex@example.com",
    "description": "Invoice settlement"
  }'

# 3. Verify OTP (if flagged by Fraud Detection Service)
curl -X POST "http://localhost:8080/api/v1/transactions/{transactionId}/verify?otp=481920"
```

</details>

---

## Architecture Decks & Deep-Dive Notes

Full system design walkthroughs, presentation decks, and Figma-ready vector diagrams are organized in [`interview-notes/`](interview-notes/):

- [`interview-notes/Banking_System_Architecture_and_Flows.pptx`](interview-notes/Banking_System_Architecture_and_Flows.pptx) — 8-slide architecture & flow presentation deck
- [`interview-notes/diagrams/system_architecture_diagram.svg`](interview-notes/diagrams/system_architecture_diagram.svg) — Figma-editable system topology diagram
- [`interview-notes/diagrams/complete_transaction_flow.svg`](interview-notes/diagrams/complete_transaction_flow.svg) — Figma-editable end-to-end sequence flow
- [`interview-notes/diagrams/interactive_architecture_viewer.html`](interview-notes/diagrams/interactive_architecture_viewer.html) — Interactive browser-based architecture explorer
- [`interview-notes/01_SERVICES_ARCHITECTURE.md`](interview-notes/01_SERVICES_ARCHITECTURE.md) — Detailed microservice breakdown
- [`interview-notes/02_END_TO_END_FLOWS_WITH_DIAGRAMS.md`](interview-notes/02_END_TO_END_FLOWS_WITH_DIAGRAMS.md) — Sequence & state machine diagrams
- [`interview-notes/03_KAFKA_AND_REDIS_DEEP_DIVE.md`](interview-notes/03_KAFKA_AND_REDIS_DEEP_DIVE.md) — Kafka topics & Redis state engine deep dive
- [`interview-notes/04_SAGA_TRANSACTIONS_AND_RESILIENCY.md`](interview-notes/04_SAGA_TRANSACTIONS_AND_RESILIENCY.md) — SAGA pattern, compensations & idempotency
- [`interview-notes/05_INTERVIEW_QUESTIONS_AND_ANSWERS.md`](interview-notes/05_INTERVIEW_QUESTIONS_AND_ANSWERS.md) — Architecture Q&A & scalability notes
