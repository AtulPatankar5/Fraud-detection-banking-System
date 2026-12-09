export type AccountType = 'SAVINGS' | 'CURRENT' | 'FIXED_DEPOSIT'

export type AccountStatus = 'ACTIVE' | 'BLOCKED' | 'CLOSED'

export type ReportStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export interface AccountResponse {
  id: string
  accountNumber: string
  accountHolderName: string
  email: string
  phone: string
  accountType: AccountType
  accountStatus: AccountStatus
  balance: number
  dailyTransactionLimit: number
  createdAt: string
}

export interface CreateAccountRequest {
  accountHolderName: string
  email: string
  phone: string
  accountType: AccountType
  initialDeposit: number
}

export interface AccountDashboardResponse {
  totalAccounts: number
  activeAccounts: number
  totalBalance: number
}

export interface AccountReport {
  id: string
  requestedBy: string
  status: ReportStatus
  filePath: string | null
  errorMessage: string | null
  requestedAt: string
  completedAt: string | null
}
