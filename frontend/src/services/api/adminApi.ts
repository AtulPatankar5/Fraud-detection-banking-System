import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  AdminCustomerSummary,
  AdminOverviewMetrics,
  ApiClientError,
  AuditLogEntry,
} from '@/types'
import { accountApi } from './accountApi'

function pendingAdminEndpointError(path: string, notes?: string): ApiClientError {
  return {
    message: notes ?? 'Admin analytics REST endpoint is pending implementation.',
    status: 501,
    code: 'ENDPOINT_NOT_IMPLEMENTED',
    details: `Pending backend REST endpoint: ${path}`,
    isEndpointMissing: true,
  }
}

export const adminApi = {
  /**
   * Uses the real GET /api/v1/accounts/dashboard/summary endpoint (which returns
   * global totals for ADMIN JWTs) and surfaces null for metrics lacking backend APIs.
   */
  async getOverviewMetrics(): Promise<AdminOverviewMetrics> {
    const accountSummary = await accountApi.getDashboardSummary()
    return {
      totalCustomers: null,
      totalAccounts: accountSummary.totalAccounts,
      activeAccounts: accountSummary.activeAccounts,
      totalBalance: accountSummary.totalBalance,
      totalTransactions: null,
      totalTransactionVolume: null,
      successfulTransactions: null,
      failedTransactions: null,
      flaggedTransactions: null,
      fraudDetectionRate: null,
    }
  },

  async listCustomers(): Promise<AdminCustomerSummary[]> {
    return Promise.reject(
      pendingAdminEndpointError(
        API_ENDPOINTS.ADMIN.CUSTOMERS.path,
        API_ENDPOINTS.ADMIN.CUSTOMERS.notes,
      ),
    )
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    return Promise.reject(
      pendingAdminEndpointError(
        API_ENDPOINTS.ADMIN.AUDIT_LOGS.path,
        API_ENDPOINTS.ADMIN.AUDIT_LOGS.notes,
      ),
    )
  },
}
