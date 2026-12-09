# API Integration Status & Missing Backend Contracts

All frontend HTTP requests route exclusively through the API Gateway (`VITE_API_BASE_URL=http://localhost:8080`). No microservice port (`8081`–`8086`) is ever called directly from the browser.

---

## 1. Integrated Backend Endpoints (Verified Against Java Source)

| Domain | Method & Path | Frontend Module | Notes |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/register` | `authApi.register` | Returns `RegisterResponse` directly (unwrapped); backend enforces `Role.USER` |
| **Auth** | `POST /api/v1/auth/login` | `authApi.login` | Returns `ApiResponse<LoginResponse>` with JWT + refresh token |
| **Auth** | `POST /api/v1/auth/refresh` | `authApi.refresh` / `axiosClient` | Single-flight refresh rotation |
| **Auth** | `POST /api/v1/auth/logout` | `authApi.logout` | Revokes JWT `jti` in Redis + refresh token family |
| **Account** | `POST /api/v1/accounts/create` | `accountApi.createAccount` | Creates `SAVINGS`, `CURRENT`, or `FIXED_DEPOSIT` account |
| **Account** | `GET /api/v1/accounts/{accountNumber}` | `accountApi.getAccountByNumber` | Ownership-checked via `userId` JWT claim |
| **Account** | `GET /api/v1/accounts/{accountNumber}/balance` | `accountApi.getBalance` | Returns `BigDecimal` balance |
| **Account** | `PUT /api/v1/accounts/{accountNumber}/block` | `accountApi.blockAccount` | Sets status to `BLOCKED` |
| **Account** | `GET /api/v1/accounts/dashboard/summary` | `accountApi.getDashboardSummary` | Returns global totals for `ADMIN`, scoped totals for `USER` |
| **Account** | `GET /api/v1/accounts/{accountNumber}/dashboard` | `accountApi.getAccountTransactionDashboard` | Parallel `CompletableFuture` account + history |
| **Account** | `GET /api/v1/accounts/{accountNumber}/notification-dashboard` | `accountApi.getAccountNotificationDashboard` | Account + notification preferences |
| **Reports** | `POST /api/v1/accounts/reports?requestedBy=...` | `accountApi.generateReport` | Queues async CSV generation |
| **Reports** | `GET /api/v1/accounts/reports/{reportId}` | `accountApi.getReportStatus` | Polled until `COMPLETED` or `FAILED` |
| **Reports** | `GET /api/v1/accounts/reports/{reportId}/download` | `accountApi.downloadReport` | Downloads `text/csv` blob |
| **Transaction** | `POST /api/v1/transactions/transfer` | `transactionApi.initiateTransfer` | Initiates SAGA transfer (`PROCESSING`) |
| **Transaction** | `GET /api/v1/transactions/{transactionId}` | `transactionApi.getTransaction` | Polled during `PENDING` / `PROCESSING` |
| **Transaction** | `GET /api/v1/transactions/account/{accountNumber}/history` | `transactionApi.getAccountHistory` | Returns `TransactionResponse[]` |
| **Transaction** | `POST /api/v1/transactions/{transactionId}/verify?otp=...` | `transactionApi.verifyOtp` | Verifies 6-digit OTP (`COMPLETED` or `FLAGGED` SAGA refund) |
| **Transaction** | `POST /api/v1/transactions/{transactionId}/resend-otp` | `transactionApi.resendOtp` | Resends OTP with 60s cooldown |
| **Payment** | `POST /api/v1/payments/create-order` | `paymentApi.createOrder` | Creates Razorpay order (`PaymentOrderResponse`) |

---

## 2. Gateway & Security Configuration Notes

1. **CORS on `api-gateway`**: `api-gateway` currently has no browser CORS configuration for Vite (`http://localhost:5173`). Configure `spring.cloud.gateway.server.webflux.globalcors` when connecting a live browser session.
2. **HMAC Payload Integrity via Server-Side BFF (`PayloadIntegrityFilter`)**: `api-gateway/application.yaml` enforces `X-Client-Id`, `X-Timestamp`, `X-Nonce`, `X-Content-Hash`, and `X-Signature`. Rather than exposing `REACT_CLIENT_SECRET` in browser bundles or `VITE_*` variables, all browser requests target `/api/*` through the server-side Node BFF proxy (`frontend/bff/proxyHandler.mjs` in Vite dev/preview and `frontend/bff/server.mjs` standalone), which computes the exact raw-body SHA-256 and HMAC-SHA256 signature server-side and forwards to `http://localhost:8080`.
3. **Notification Gateway Route Missing**: `notification-service` exposes `/api/v1/notifications/preferences` and `/api/v1/notifications/reprocess/payment-failed`, but `/api/v1/notifications/**` is not yet configured in `api-gateway`'s `application-dev.yaml` or `application-prod.yaml`.

---

## 3. Missing Backend APIs (Documented Integration Boundaries)

The frontend renders explicit `ApiBoundaryBanner` notices and never fabricates success responses for these unimplemented backend endpoints:

| Module | Missing Endpoint | Expected Contract |
| :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/forgot-password` | `{ email: string } -> ApiResponse<void>` |
| **Auth** | `POST /api/v1/auth/change-password` | `{ currentPassword: string, newPassword: string } -> ApiResponse<void>` |
| **Account** | `GET /api/v1/accounts` | Scoped list for `USER` / paginated list for `ADMIN` -> `ApiResponse<AccountResponse[]>` |
| **Transaction** | `GET /api/v1/transactions` | Paginated & filtered global transactions for `ADMIN` -> `ApiResponse<Page<TransactionResponse>>` |
| **Fraud** | `GET /api/v1/fraud/alerts` (+ Gateway route) | `fraud-detection-service` is currently Kafka-only -> `ApiResponse<FraudAlert[]>` |
| **Fraud** | `GET /api/v1/fraud/alerts/{alertId}` | Detailed fraud scoring & timeline -> `ApiResponse<FraudAlert>` |
| **Fraud** | `POST /api/v1/fraud/alerts/{alertId}/review` | `{ decision: 'REVIEWED' \| 'APPROVED' \| 'REJECTED' } -> ApiResponse<FraudAlert>` |
| **Fraud** | `GET /api/v1/fraud/analytics` | Time-series fraud trends -> `ApiResponse<FraudTrendPoint[]>` |
| **Payment** | `GET /api/v1/payments` | Global / user payment history -> `ApiResponse<PaymentRecord[]>` |
| **Notification** | `GET /api/v1/notifications` (+ Gateway route) | User/admin notification feed & read state -> `ApiResponse<NotificationFeedItem[]>` |
| **Admin** | `GET /api/v1/admin/overview` | Total customers, global tx counts, volume, fraud detection rate -> `ApiResponse<AdminOverviewMetrics>` |
| **Admin** | `GET /api/v1/admin/customers` | Customer directory + search -> `ApiResponse<AdminCustomerSummary[]>` |
| **Admin** | `GET /api/v1/admin/audit-logs` | Security & gateway audit trail -> `ApiResponse<AuditLogEntry[]>` |
