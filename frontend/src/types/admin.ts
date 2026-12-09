export interface AdminOverviewMetrics {
  totalCustomers: number | null
  totalAccounts: number
  activeAccounts: number
  totalBalance: number
  totalTransactions: number | null
  totalTransactionVolume: number | null
  successfulTransactions: number | null
  failedTransactions: number | null
  flaggedTransactions: number | null
  fraudDetectionRate: number | null
}

export interface AdminCustomerSummary {
  userId: number
  fullName: string
  email: string
  role: string
  enabled: boolean
  accountCount: number
  createdAt: string
}

export interface AuditLogEntry {
  eventId: string
  user: string
  action: string
  resource: string
  ipAddress?: string
  timestamp: string
  result: 'SUCCESS' | 'DENIED' | 'FAILED'
}
