import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  AccountDashboardResponse,
  AccountNotificationDashboardResponse,
  AccountReport,
  AccountResponse,
  AccountTransactionDashboardResponse,
  ApiClientError,
  ApiResponse,
  CreateAccountRequest,
} from '@/types'
import { axiosClient } from './axiosClient'

export const accountApi = {
  async createAccount(payload: CreateAccountRequest): Promise<AccountResponse> {
    const { data } = await axiosClient.post<ApiResponse<AccountResponse>>(
      API_ENDPOINTS.ACCOUNTS.CREATE.path,
      payload,
    )
    return data.data
  },

  async getAccountByNumber(accountNumber: string): Promise<AccountResponse> {
    const { data } = await axiosClient.get<ApiResponse<AccountResponse>>(
      API_ENDPOINTS.ACCOUNTS.BY_NUMBER(accountNumber),
    )
    return data.data
  },

  async getBalance(accountNumber: string): Promise<number> {
    const { data } = await axiosClient.get<ApiResponse<number>>(
      API_ENDPOINTS.ACCOUNTS.BALANCE(accountNumber),
    )
    return data.data
  },

  async blockAccount(accountNumber: string): Promise<void> {
    await axiosClient.put<ApiResponse<null>>(
      API_ENDPOINTS.ACCOUNTS.BLOCK(accountNumber),
    )
  },

  async getDashboardSummary(): Promise<AccountDashboardResponse> {
    const { data } = await axiosClient.get<ApiResponse<AccountDashboardResponse>>(
      API_ENDPOINTS.ACCOUNTS.DASHBOARD_SUMMARY.path,
    )
    return data.data
  },

  async getAccountTransactionDashboard(
    accountNumber: string,
  ): Promise<AccountTransactionDashboardResponse> {
    const { data } = await axiosClient.get<
      ApiResponse<AccountTransactionDashboardResponse>
    >(API_ENDPOINTS.ACCOUNTS.ACCOUNT_DASHBOARD(accountNumber))
    return data.data
  },

  async getAccountNotificationDashboard(
    accountNumber: string,
  ): Promise<AccountNotificationDashboardResponse> {
    const { data } = await axiosClient.get<
      ApiResponse<AccountNotificationDashboardResponse>
    >(API_ENDPOINTS.ACCOUNTS.NOTIFICATION_DASHBOARD(accountNumber))
    return data.data
  },

  async generateReport(requestedBy: string): Promise<AccountReport> {
    const { data } = await axiosClient.post<ApiResponse<AccountReport>>(
      API_ENDPOINTS.ACCOUNTS.REPORTS_GENERATE.path,
      null,
      { params: { requestedBy } },
    )
    return data.data
  },

  async getReportStatus(reportId: string): Promise<AccountReport> {
    const { data } = await axiosClient.get<ApiResponse<AccountReport>>(
      API_ENDPOINTS.ACCOUNTS.REPORT_STATUS(reportId),
    )
    return data.data
  },

  async downloadReport(reportId: string): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>(
      API_ENDPOINTS.ACCOUNTS.REPORT_DOWNLOAD(reportId),
      { responseType: 'blob' },
    )
    return data
  },

  async listAccounts(): Promise<AccountResponse[]> {
    const err: ApiClientError = {
      message:
        API_ENDPOINTS.ACCOUNTS.LIST_ALL.notes ??
        'GET /api/v1/accounts is not implemented in AccountController.',
      status: 501,
      code: 'ENDPOINT_NOT_IMPLEMENTED',
      isEndpointMissing: true,
    }
    return Promise.reject(err)
  },
}
