import type { AccountResponse } from './account'

export interface NotificationPreferenceResponse {
  email: string
  emailEnabled: boolean
  smsEnabled: boolean
  transactionAlerts: boolean
  fraudAlerts: boolean
}

export interface AccountNotificationDashboardResponse {
  account: AccountResponse
  notificationPreferences: NotificationPreferenceResponse
}

export type NotificationCategory =
  | 'TRANSACTION'
  | 'FRAUD_VERIFICATION'
  | 'ACCOUNT'
  | 'SECURITY'
  | 'PAYMENT'

export interface NotificationFeedItem {
  id: string
  recipient: string
  type: NotificationCategory
  title: string
  message: string
  status: 'SENT' | 'FAILED' | 'RETRYING' | 'PENDING'
  deliveryAttempts: number
  read: boolean
  createdAt: string
}
