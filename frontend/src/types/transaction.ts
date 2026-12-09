import type { AccountResponse } from './account'

export type TransactionStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PENDING_VERIFICATION'
  | 'COMPLETED'
  | 'FAILED'
  | 'FLAGGED'

export type TransactionType = 'DEPOSIT' | 'WITHDRAW' | 'PAYMENT' | 'TRANSFER'

export interface TransactionResponse {
  id: string
  senderAccountNumber: string
  receiverAccountNumber: string
  amount: number
  type: TransactionType
  status: TransactionStatus
  description: string | null
  failureReason: string | null
  referenceNumber: string | null
  createdAt: string
  completedAt: string | null
}

export interface TransactionHistoryResponse {
  id: string
  description: string | null
  amount: number
  senderAccountNumber: string
  receiverAccountNumber: string
  status: TransactionStatus | string
  type: TransactionType | string
  referenceNumber: string | null
  completedAt: string | null
  createdAt: string
  failureReason: string | null
}

export interface AccountTransactionDashboardResponse {
  account: AccountResponse
  transactions: TransactionHistoryResponse[]
}

export interface TransferRequest {
  senderAccountNumber: string
  receiverAccountNumber: string
  amount: number
  email?: string
  description?: string
}
