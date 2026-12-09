# Frontend Development Progress

Status tracking across all autonomous engineering phases.

## Phase 0 — Backend Inspection
- [x] Inspected `api-gateway` (`SecurityConfig`, `PayloadIntegrityFilter`, `HmacSignatureUtil`, `application*.yaml`)
- [x] Inspected `auth-service` (`AuthController`, `AuthService`, `JwtService`, DTOs, `ApiResponse`)
- [x] Inspected `account-service` (`AccountController`, `AccountReportController`, `AccountService`, DTOs, `AccountReport`)
- [x] Inspected `transaction-service` (`TransactionController`, DTOs, `TransactionStatus`, `ErrorCode`)
- [x] Inspected `payment-service` (`PaymentController`, `CreatePaymentRequest`, `PaymentOrderResponse`)
- [x] Inspected `notification-service` (`NotificationPreferenceController`, `NotificationRecoveryController`)
- [x] Inspected `fraud-detection-service` (`application.yaml` — verified Kafka-only architecture without REST endpoints)

## Phase 1 — Project Foundation
- [x] Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 configured
- [x] Global design tokens (`src/styles/tokens.css`) for Admin, Customer, Light, and Dark modes
- [x] shadcn/ui primitives (`src/components/ui/`) + reusable common/feedback/table/chart components
- [x] `AppProviders` (`ErrorBoundary`, `QueryClientProvider`, `ThemeSynchronizer`, `Sonner`)
- [x] `AuthLayout`, `AdminLayout`, `CustomerLayout` with responsive mobile drawer navigation
- [x] `NotFoundPage`, `UnauthorizedPage`, `RouteErrorPage`

## Phase 2 — Authentication & Authorization
- [x] `LoginPage` & `LoginForm` (React Hook Form + Zod, show/hide password, remember me, forgot password boundary notice)
- [x] `RegisterPage` & `RegisterForm` (`POST /api/v1/auth/register`)
- [x] `useAuthStore` with session persistence (`sessionStorage` / `localStorage` on Remember Me)
- [x] Axios interceptors (`Authorization: Bearer`, single-flight `POST /api/v1/auth/refresh`, 401/403 handling)
- [x] `ProtectedRoute` & `GuestOnlyRoute` enforcing `ADMIN` -> `/admin/*` and `USER` -> `/user/*`

## Phase 3 — Customer Portal
- [x] `CustomerDashboardPage` (`GET /api/v1/accounts/dashboard/summary`, account cards, activity chart, recent transactions)
- [x] `CustomerAccountsPage` (`POST /api/v1/accounts/create`, `GET /api/v1/accounts/{acc}`, `GET /api/v1/accounts/{acc}/dashboard`, Razorpay deposit order `POST /api/v1/payments/create-order`)
- [x] `CustomerTransferPage` (4-step transfer flow, polling `GET /api/v1/transactions/{id}`, handling all 6 statuses)
- [x] `OtpVerificationCard` (`POST /verify?otp=...`, `POST /resend-otp`, 60s resend cooldown, 5m expiry countdown, attempt tracking)
- [x] `CustomerTransactionsPage` (search, status filter, TanStack Table, details modal + inline OTP)
- [x] `CustomerNotificationsPage`, `CustomerProfilePage`, `CustomerSecurityPage`

## Phase 4 — Admin Portal
- [x] `AdminDashboardPage` (8 KPI slots, live account totals, Recharts volume & status distribution charts, live account transaction inspector)
- [x] `AdminFraudMonitoringPage` & `AdminFraudDetailPage` (risk filters, TanStack Table, live transaction/account triage, `ConfirmDialog` + `PUT /api/v1/accounts/{acc}/block`)
- [x] `AdminTransactionsPage`, `AdminCustomersPage`, `AdminAccountsPage`, `AdminPaymentsPage`, `AdminNotificationsPage`, `AdminAuditLogsPage`
- [x] `AdminReportsPage` (`POST /api/v1/accounts/reports`, polling `/reports/{id}`, CSV download `/reports/{id}/download`)
- [x] `AdminSettingsPage`

## Phase 5 & 6 — API Layer, Real-Time Polling, Testing & QA
- [x] All 7 API client modules + centralized `API_ENDPOINTS` registry
- [x] Configurable TanStack Query polling (`3s` active transfers, `2.5s` async reports, `15s` fraud, `20s` notifications, `30s` dashboards)
- [x] Vitest + React Testing Library unit/integration tests (`src/test/*.test.{ts,tsx}`)
- [x] Playwright E2E configuration & smoke tests (`e2e/auth-and-navigation.spec.ts`)
- [x] Production build, lint, and test verification
