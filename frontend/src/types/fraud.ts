import type { TransactionStatus } from './transaction'

export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'

export interface FraudAlert {
  alertId: string
  transactionId: string
  senderAccountNumber: string
  receiverAccountNumber: string
  amount: number
  riskScore: number
  riskLevel: RiskLevel
  detectionReason: string
  status: TransactionStatus | 'REVIEWED' | 'APPROVED' | 'REJECTED'
  createdAt: string
  reviewedBy?: string
  reviewedAt?: string
  timeline?: {
    timestamp: string
    event: string
    detail: string
  }[]
}

export interface FraudTrendPoint {
  date: string
  totalTransactions: number
  flaggedCount: number
  completedCount: number
  failedCount: number
}

export interface FraudFilterParams {
  riskLevel?: RiskLevel | 'ALL'
  status?: string
  search?: string
  minAmount?: number
  maxAmount?: number
  dateFrom?: string
  dateTo?: string
}
