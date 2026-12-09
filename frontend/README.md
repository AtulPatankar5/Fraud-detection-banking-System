# Aegis Ledger — Enterprise Banking & Fraud Detection Frontend

Enterprise React 19 + TypeScript frontend for the Java Spring Boot Banking & Real-Time Fraud Detection Microservices Platform, routed exclusively through the API Gateway (`http://localhost:8080`).

## Architecture Overview

- **Admin Portal (`/admin/*`)**: Dark navy (`#101B2D`) enterprise console with `#3B82F6` blue accents, TanStack Table data grids, Recharts analytics, Fraud Monitoring & Alert Details, Account freeze controls (`PUT /api/v1/accounts/{accountNumber}/block`), Async CSV Report generation/download, and API boundary banners for pending backend analytics APIs.
- **Customer Portal (`/user/*`)**: Clean white & light-grey banking experience with `#059669` emerald green accents, account creation & balance overview, 4-step SAGA money transfer flow, real-time polling, step-up 6-digit 2FA OTP verification, transaction history, notifications, profile, and session security controls.
- **Security & Gateway**:
  - All HTTP requests target `VITE_API_BASE_URL` (`http://localhost:8080`) via Axios (`src/services/api/axiosClient.ts`) with `withCredentials: true`, Bearer JWT injection, single-flight refresh token rotation (`POST /api/v1/auth/refresh`), and strict 401/403 error propagation.
  - **Token Storage Note**: Because `AuthController` returns `accessToken` and `refreshToken` in the JSON response body (`LoginResponse`) rather than setting `HttpOnly` cookies, tokens are held in memory/Zustand and persisted in `sessionStorage` (or `localStorage` only when "Remember this device" is checked). For maximum XSS protection in production, migrating refresh tokens to `HttpOnly; Secure; SameSite=Strict` cookies on `auth-service` / `api-gateway` is recommended.
  - **Server-Side BFF HMAC Request Signing (`bff/`)**: `api-gateway` (`http://localhost:8080`) enforces `PayloadIntegrityFilter` (`X-Client-Id`, `X-Timestamp`, `X-Nonce`, `X-Content-Hash`, `X-Signature`). To ensure `REACT_CLIENT_SECRET` is never exposed in browser JS bundles, `VITE_*` variables, or `localStorage`/`sessionStorage`, all `/api/*` requests from Axios pass through the server-side BFF signing proxy (`bff/proxyHandler.mjs` mounted automatically in `vite.config.ts` during `npm run dev`, or standalone via `npm run bff` on port `3001`). The BFF hashes the exact raw body bytes, generates a fresh timestamp and UUID nonce per request, signs with HMAC-SHA256 server-side, and forwards to `http://localhost:8080`.

## Technology Stack

- React 19, TypeScript (strict mode), Vite 8, Tailwind CSS v4, shadcn/ui (Radix primitives)
- React Router DOM 7, Zustand 5, TanStack Query 5, TanStack Table 8, Recharts 3
- React Hook Form, Zod, Axios, Lucide React, Sonner, date-fns
- Vitest, React Testing Library, Playwright

## Prerequisites

- Node.js 20+ (verified on Node v24.13.0)
- npm 10+ (verified on npm 11.6.2)

## Environment Setup

Copy `.env.example` to `.env` if needed:

```bash
cp .env.example .env
```

Client `.env` (public config only, no secrets):

```env
VITE_API_BASE_URL=
VITE_APP_NAME=Aegis Ledger
```

Server-side BFF `.env.bff` (Node process only, never prefixed with `VITE_`):

```env
BFF_PORT=3001
BFF_GATEWAY_URL=http://localhost:8080
BFF_CLIENT_ID=react-client
REACT_CLIENT_SECRET=<matching REACT_CLIENT_SECRET from root .env>
```

## Running the Application

```bash
cd frontend
npm install
npm run dev        # Starts Vite + integrated server-side BFF signing proxy -> :8080
npm run bff        # (Optional) Standalone Node BFF signing proxy on http://localhost:3001
```

Open `http://localhost:5173`.

## Build, Lint & Test Commands

```bash
cd frontend
npm run build      # TypeScript strict check (tsc -b) + Vite production bundle
npm run lint       # oxlint static analysis
npm run test       # Vitest + React Testing Library unit/integration suite
npm run test:e2e   # Playwright end-to-end tests (run `npx playwright install` first if needed)
```
