export interface EndpointSpec {
  path: string
  implementedInBackend: boolean
  gatewayRouted: boolean
  notes?: string
}

/**
 * Centralized API endpoint registry routed exclusively through the API Gateway (port 8080).
 * Endpoints marked `implementedInBackend: false` are documented integration boundaries
 * for missing backend REST contracts.
 */
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: {
      path: '/api/v1/auth/register',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    LOGIN: {
      path: '/api/v1/auth/login',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    REFRESH: {
      path: '/api/v1/auth/refresh',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    LOGOUT: {
      path: '/api/v1/auth/logout',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    CHANGE_PASSWORD: {
      path: '/api/v1/auth/change-password',
      implementedInBackend: false,
      gatewayRouted: true,
      notes: 'Pending AuthController endpoint for password updates.',
    },
    FORGOT_PASSWORD: {
      path: '/api/v1/auth/forgot-password',
      implementedInBackend: false,
      gatewayRouted: true,
      notes: 'Pending AuthController endpoint for password recovery.',
    },
  },

  ACCOUNTS: {
    CREATE: {
      path: '/api/v1/accounts/create',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    BY_NUMBER: (accountNumber: string) =>
      `/api/v1/accounts/${encodeURIComponent(accountNumber)}`,
    BALANCE: (accountNumber: string) =>
      `/api/v1/accounts/${encodeURIComponent(accountNumber)}/balance`,
    BLOCK: (accountNumber: string) =>
      `/api/v1/accounts/${encodeURIComponent(accountNumber)}/block`,
    DASHBOARD_SUMMARY: {
      path: '/api/v1/accounts/dashboard/summary',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    ACCOUNT_DASHBOARD: (accountNumber: string) =>
      `/api/v1/accounts/${encodeURIComponent(accountNumber)}/dashboard`,
    NOTIFICATION_DASHBOARD: (accountNumber: string) =>
      `/api/v1/accounts/${encodeURIComponent(accountNumber)}/notification-dashboard`,
    REPORTS_GENERATE: {
      path: '/api/v1/accounts/reports',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    REPORT_STATUS: (reportId: string) =>
      `/api/v1/accounts/reports/${encodeURIComponent(reportId)}`,
    REPORT_DOWNLOAD: (reportId: string) =>
      `/api/v1/accounts/reports/${encodeURIComponent(reportId)}/download`,
    LIST_ALL: {
      path: '/api/v1/accounts',
      implementedInBackend: false,
      gatewayRouted: true,
      notes: 'Pending AccountController GET /api/v1/accounts (scoped by user or paginated for ADMIN).',
    },
  },

  TRANSACTIONS: {
    TRANSFER: {
      path: '/api/v1/transactions/transfer',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    BY_ID: (transactionId: string) =>
      `/api/v1/transactions/${encodeURIComponent(transactionId)}`,
    ACCOUNT_HISTORY: (accountNumber: string) =>
      `/api/v1/transactions/account/${encodeURIComponent(accountNumber)}/history`,
    VERIFY_OTP: (transactionId: string) =>
      `/api/v1/transactions/${encodeURIComponent(transactionId)}/verify`,
    RESEND_OTP: (transactionId: string) =>
      `/api/v1/transactions/${encodeURIComponent(transactionId)}/resend-otp`,
    LIST_ALL: {
      path: '/api/v1/transactions',
      implementedInBackend: false,
      gatewayRouted: true,
      notes: 'Pending TransactionController GET /api/v1/transactions for global admin search/pagination.',
    },
  },

  PAYMENTS: {
    CREATE_ORDER: {
      path: '/api/v1/payments/create-order',
      implementedInBackend: true,
      gatewayRouted: true,
    },
    LIST_ALL: {
      path: '/api/v1/payments',
      implementedInBackend: false,
      gatewayRouted: true,
      notes: 'Pending PaymentController GET /api/v1/payments for payment history.',
    },
  },

  NOTIFICATIONS: {
    PREFERENCES: {
      path: '/api/v1/notifications/preferences',
      implementedInBackend: true,
      gatewayRouted: false,
      notes: 'Implemented in notification-service, but /api/v1/notifications/** route is not yet in api-gateway.',
    },
    REPROCESS_PAYMENT_FAILED: {
      path: '/api/v1/notifications/reprocess/payment-failed',
      implementedInBackend: true,
      gatewayRouted: false,
      notes: 'Implemented in notification-service, but /api/v1/notifications/** route is not yet in api-gateway.',
    },
    LIST: {
      path: '/api/v1/notifications',
      implementedInBackend: false,
      gatewayRouted: false,
      notes: 'Pending notification feed REST endpoint & Gateway route.',
    },
  },

  FRAUD: {
    ALERTS: {
      path: '/api/v1/fraud/alerts',
      implementedInBackend: false,
      gatewayRouted: false,
      notes: 'fraud-detection-service is currently Kafka-only without REST endpoints or Gateway route.',
    },
    ALERT_DETAIL: (alertId: string) => `/api/v1/fraud/alerts/${encodeURIComponent(alertId)}`,
    REVIEW_ALERT: (alertId: string) => `/api/v1/fraud/alerts/${encodeURIComponent(alertId)}/review`,
    ANALYTICS: {
      path: '/api/v1/fraud/analytics',
      implementedInBackend: false,
      gatewayRouted: false,
    },
  },

  ADMIN: {
    OVERVIEW: {
      path: '/api/v1/admin/overview',
      implementedInBackend: false,
      gatewayRouted: false,
      notes: 'Pending dedicated admin analytics aggregation endpoint.',
    },
    CUSTOMERS: {
      path: '/api/v1/admin/customers',
      implementedInBackend: false,
      gatewayRouted: false,
      notes: 'Pending customer directory endpoint.',
    },
    AUDIT_LOGS: {
      path: '/api/v1/admin/audit-logs',
      implementedInBackend: false,
      gatewayRouted: false,
      notes: 'Pending audit log query endpoint.',
    },
  },
} as const
