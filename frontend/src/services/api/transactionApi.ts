import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  ApiClientError,
  ApiResponse,
  TransactionResponse,
  TransferRequest,
} from '@/types'
import { axiosClient } from './axiosClient'

export const transactionApi = {
  async initiateTransfer(
    payload: TransferRequest,
  ): Promise<TransactionResponse> {
    const { data } = await axiosClient.post<ApiResponse<TransactionResponse>>(
      API_ENDPOINTS.TRANSACTIONS.TRANSFER.path,
      payload,
    )
    return data.data
  },

  async getTransaction(transactionId: string): Promise<TransactionResponse> {
    const { data } = await axiosClient.get<ApiResponse<TransactionResponse>>(
      API_ENDPOINTS.TRANSACTIONS.BY_ID(transactionId),
    )
    return data.data
  },

  async getAccountHistory(
    accountNumber: string,
  ): Promise<TransactionResponse[]> {
    const { data } = await axiosClient.get<ApiResponse<TransactionResponse[]>>(
      API_ENDPOINTS.TRANSACTIONS.ACCOUNT_HISTORY(accountNumber),
    )
    return data.data
  },

  async verifyOtp(
    transactionId: string,
    otp: string,
  ): Promise<TransactionResponse> {
    const { data } = await axiosClient.post<ApiResponse<TransactionResponse>>(
      API_ENDPOINTS.TRANSACTIONS.VERIFY_OTP(transactionId),
      null,
      { params: { otp } },
    )
    return data.data
  },

  async resendOtp(transactionId: string): Promise<TransactionResponse> {
    const { data } = await axiosClient.post<ApiResponse<TransactionResponse>>(
      API_ENDPOINTS.TRANSACTIONS.RESEND_OTP(transactionId),
    )
    return data.data
  },

  async listAllTransactions(): Promise<TransactionResponse[]> {
    const err: ApiClientError = {
      message:
        API_ENDPOINTS.TRANSACTIONS.LIST_ALL.notes ??
        'GET /api/v1/transactions is not yet exposed by TransactionController.',
      status: 501,
      code: 'ENDPOINT_NOT_IMPLEMENTED',
      isEndpointMissing: true,
    }
    return Promise.reject(err)
  },
}
