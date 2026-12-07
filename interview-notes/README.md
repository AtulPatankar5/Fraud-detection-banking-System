# Distributed Banking & Real-Time Fraud Detection Platform — Master Interview Notes

This directory contains the complete technical architecture, module-by-module implementation notes, distributed flows, and interview preparation materials for the **7-microservice Banking & Real-Time Fraud Detection System**.

---

## Document Index

| File | Scope & Topics Covered |
| :--- | :--- |
| **[01. Services Architecture](01_SERVICES_ARCHITECTURE.md)** | Complete breakdown of all **7 microservices** (`api-gateway`, `auth-service`, `account-service`, `transaction-service`, `fraud-detection-service`, `notification-service`, `payment-service`), REST APIs, entities, thread pools, and Feign clients. |
| **[02. End-to-End Flows & Diagrams](02_END_TO_END_FLOWS_WITH_DIAGRAMS.md)** | Sequence and state diagrams for Auth/JWT lifecycle, Happy Path SAGA transfer, Fraud OTP challenge & resend flow, SAGA Compensation & Account Freeze, Razorpay HMAC Webhook flow, and Async CSV Reporting. |
| **[03. Kafka & Redis Deep Dive](03_KAFKA_AND_REDIS_DEEP_DIVE.md)** | All **9 Kafka topics** + `.DLT` / `-dlt` dead-letter topics, exponential backoff policies, consumer idempotency, and all **6 Redis key patterns** (Rate Limiting, JWT Denylist, HMAC Nonces, Fraud Velocity, Moving Averages, OTP & Attempts/Cooldown). |
| **[04. SAGA, Outbox & Distributed Resiliency](04_SAGA_TRANSACTIONS_AND_RESILIENCY.md)** | Hybrid SAGA pattern, **Transactional Outbox Pattern** (`transaction-service` & `payment-service`), MySQL `PESSIMISTIC_WRITE` row locks, consumer idempotency tables, and `REQUIRES_NEW` retry isolation. |
| **[05. Interview Questions & Answers](05_INTERVIEW_QUESTIONS_AND_ANSWERS.md)** | 2-minute senior elevator pitch, deep-dive system design Q&A (JWT rotation, HMAC anti-tampering, Outbox, Pessimistic Locking, SAGA, Kafka DLT, Redis), and rapid-fire answers. |
| **[06. Final Complete Project Summary](06_FINAL_PROJECT_SUMMARY.md)** | Executive single-document summary of everything implemented, complete flow walkthroughs, full technology matrix (`Java 21/17`, `Spring Boot 4.0.0`, `Spring Cloud 2025.1.x`), and production readiness highlights. |
| **[Banking_System_Complete_Interview_Documentation.pdf](Banking_System_Complete_Interview_Documentation.pdf)** | **Printable PDF Interview Guide** containing architecture diagrams, all flows, module summaries, tech stack, and Q&A. |

---

## High-Level System Architecture

```mermaid
flowchart TB
    Client(["Client / React / Postman"])

    subgraph Edge["Edge & Security Layer"]
        GW["API Gateway :8080<br/>• Reactive WebFlux Proxy<br/>• JWT + Redis Denylist Check<br/>• HMAC PayloadIntegrityFilter<br/>• Redis Token-Bucket Rate Limiter"]
        AUTH["Auth Service :8086<br/>• Register / Login (BCrypt)<br/>• HS256 JWT + Refresh Rotation<br/>• Family Reuse Detection<br/>• Redis JWT Denylist"]
    end

    subgraph Core["Core Banking & Payment Services"]
        ACC["Account Service :8081<br/>• PESSIMISTIC_WRITE Locks<br/>• Kafka Idempotency Table<br/>• CompletableFuture Dashboards<br/>• Async CSV Reports"]
        TXN["Transaction Service :8082<br/>• Hybrid SAGA Coordinator<br/>• Transactional Outbox<br/>• Redis OTP + Attempts/Cooldown"]
        PAY["Payment Service :8083<br/>• Razorpay SDK 1.4.10<br/>• HMAC Webhook Verifier<br/>• Webhook Retry + Outbox"]
    end

    subgraph Async["Async Intelligence & Alerting"]
        FRD["Fraud Detection Service :8084<br/>• Velocity Counter (60s)<br/>• 5x Moving Avg Anomaly<br/>• >90% Balance Drain<br/>• Kafka .DLT Error Handler"]
        NOT["Notification Service :8085<br/>• JavaMailSender SMTP<br/>• SHA-256 DB Idempotency<br/>• -dlt & Recovery API<br/>• Preferences API"]
    end

    subgraph Infra["Infrastructure Backbone"]
        RD[("Redis 7 :6379<br/>Rate Limits • Nonces • Denylist<br/>Velocity • Moving Avg • OTP")]
        KFK[("Apache Kafka 7.4.0 :9092<br/>9 Topics + Dead Letter Topics")]
        DB[("MySQL 8.0 :3306 (host 3307)<br/>5 Isolated Service Schemas")]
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
    ACC -->|"Async Dashboard Feign"| TXN
    ACC -->|"Async Dashboard Feign"| NOT
    NOT -->|"Fetch Email Feign"| ACC

    TXN -->|"Outbox Polling"| KFK
    PAY -->|"Outbox Polling"| KFK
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

## Service Port, Database & Role Matrix

| Microservice | Port | MySQL Schema | Redis Usage | Kafka Role |
| :--- | :---: | :--- | :--- | :--- |
| **`api-gateway`** | `8080` | Stateless | Rate Limiter, `jwt:denylist:*`, `payload:nonce:*` | None |
| **`account-service`** | `8081` | `a_account_service_db` | None | Consumer (`transaction.completed`, `fraud.detected`) |
| **`transaction-service`** | `8082` | `b_transaction_service_db` | OTP, attempts, resend count & cooldown | Outbox Producer + Consumer (`fraud.check.clean`, `verification.required`) |
| **`payment-service`** | `8083` | `c_payment_service_db` | None | Outbox Producer (`payment.completed`, `payment.failed`) |
| **`fraud-detection-service`** | `8084` | None | `fraud:velocity:*`, `fraud.avg_amount:*` | Consumer (`transaction.initiated`) + Producer + `.DLT` |
| **`notification-service`** | `8085` | `d_notification_service_db` | None | Consumer (6 topics, `-dlt`) + Recovery Producer |
| **`auth-service`** | `8086` | `e_auth_service_db` | `jwt:denylist:{jti}` | None |
