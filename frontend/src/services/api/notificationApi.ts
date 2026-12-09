import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  ApiClientError,
  NotificationFeedItem,
  NotificationPreferenceResponse,
} from '@/types'
import { axiosClient } from './axiosClient'

export interface ReprocessPaymentFailedPayload {
  eventId: string
  accountNumber: string
  amount: number
  paymentId: string
  reason?: string
}

export const notificationApi = {
  async getPreferences(email: string): Promise<NotificationPreferenceResponse> {
    const { data } = await axiosClient.get<NotificationPreferenceResponse>(
      API_ENDPOINTS.NOTIFICATIONS.PREFERENCES.path,
      { params: { email } },
    )
    return data
  },

  async reprocessPaymentFailed(
    payload: ReprocessPaymentFailedPayload,
  ): Promise<string> {
    const { data } = await axiosClient.post<string>(
      API_ENDPOINTS.NOTIFICATIONS.REPROCESS_PAYMENT_FAILED.path,
      payload,
    )
    return data
  },

  async listNotifications(): Promise<NotificationFeedItem[]> {
    const err: ApiClientError = {
      message:
        API_ENDPOINTS.NOTIFICATIONS.LIST.notes ??
        'Notification list REST API & Gateway route are pending.',
      status: 501,
      code: 'ENDPOINT_NOT_IMPLEMENTED',
      isEndpointMissing: true,
    }
    return Promise.reject(err)
  },
}
