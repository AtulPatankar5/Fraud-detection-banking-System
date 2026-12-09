export const ROUTES = {
  ROOT: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  UNAUTHORIZED: '/unauthorized',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_FRAUD: '/admin/fraud',
  ADMIN_FRAUD_DETAIL: '/admin/fraud/:alertId',
  ADMIN_TRANSACTIONS: '/admin/transactions',
  ADMIN_CUSTOMERS: '/admin/customers',
  ADMIN_ACCOUNTS: '/admin/accounts',
  ADMIN_PAYMENTS: '/admin/payments',
  ADMIN_NOTIFICATIONS: '/admin/notifications',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_SETTINGS: '/admin/settings',
  USER_DASHBOARD: '/user/dashboard',
  USER_ACCOUNTS: '/user/accounts',
  USER_TRANSFER: '/user/transfer',
  USER_TRANSACTIONS: '/user/transactions',
  USER_NOTIFICATIONS: '/user/notifications',
  USER_PROFILE: '/user/profile',
  USER_SECURITY: '/user/security',
} as const

export const POLLING_INTERVALS = {
  FAST_TRANSACTION_MS: 3_000,
  STANDARD_DASHBOARD_MS: 30_000,
  FRAUD_ALERTS_MS: 15_000,
  NOTIFICATIONS_MS: 20_000,
  REPORT_STATUS_MS: 2_500,
} as const

export const OTP_CONFIG = {
  LENGTH: 6,
  EXPIRY_SECONDS: 300,
  RESEND_COOLDOWN_SECONDS: 60,
  MAX_ATTEMPTS: 5,
  MAX_RESENDS: 3,
} as const

export const AUTH_STORAGE_NOTE =
  'Access and refresh tokens are held in memory with optional sessionStorage persistence when "Remember me" is enabled; HttpOnly cookie credentials are also sent via withCredentials: true when supported by the Gateway.'
