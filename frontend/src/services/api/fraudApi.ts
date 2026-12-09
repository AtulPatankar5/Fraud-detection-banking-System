import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  ApiClientError,
  FraudAlert,
  FraudFilterParams,
  FraudTrendPoint,
} from '@/types'

function pendingFraudEndpointError(path: string): ApiClientError {
  return {
    message:
      'fraud-detection-service currently processes Kafka events without a REST API or API Gateway route.',
    status: 501,
    code: 'ENDPOINT_NOT_IMPLEMENTED',
    details: `Pending backend REST endpoint: ${path}`,
    isEndpointMissing: true,
  }
}

export const fraudApi = {
  async listAlerts(_params?: FraudFilterParams): Promise<FraudAlert[]> {
    return Promise.reject(
      pendingFraudEndpointError(API_ENDPOINTS.FRAUD.ALERTS.path),
    )
  },

  async getAlertById(alertId: string): Promise<FraudAlert> {
    return Promise.reject(
      pendingFraudEndpointError(API_ENDPOINTS.FRAUD.ALERT_DETAIL(alertId)),
    )
  },

  async reviewAlert(
    alertId: string,
    _decision: 'REVIEWED' | 'APPROVED' | 'REJECTED',
  ): Promise<FraudAlert> {
    return Promise.reject(
      pendingFraudEndpointError(API_ENDPOINTS.FRAUD.REVIEW_ALERT(alertId)),
    )
  },

  async getTrends(): Promise<FraudTrendPoint[]> {
    return Promise.reject(
      pendingFraudEndpointError(API_ENDPOINTS.FRAUD.ANALYTICS.path),
    )
  },
}
