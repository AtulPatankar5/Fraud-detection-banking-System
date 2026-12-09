import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  ApiClientError,
  ApiResponse,
  CreatePaymentRequest,
  PaymentOrderResponse,
  PaymentRecord,
} from '@/types'
import { axiosClient } from './axiosClient'

export const paymentApi = {
  async createOrder(
    payload: CreatePaymentRequest,
  ): Promise<PaymentOrderResponse> {
    const { data } = await axiosClient.post<ApiResponse<PaymentOrderResponse>>(
      API_ENDPOINTS.PAYMENTS.CREATE_ORDER.path,
      payload,
    )
    return data.data
  },

  async listPayments(): Promise<PaymentRecord[]> {
    const err: ApiClientError = {
      message:
        API_ENDPOINTS.PAYMENTS.LIST_ALL.notes ??
        'GET /api/v1/payments is not yet exposed by PaymentController.',
      status: 501,
      code: 'ENDPOINT_NOT_IMPLEMENTED',
      isEndpointMissing: true,
    }
    return Promise.reject(err)
  },
}
