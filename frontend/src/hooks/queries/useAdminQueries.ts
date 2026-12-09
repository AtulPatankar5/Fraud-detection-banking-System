import { useMutation, useQuery } from '@tanstack/react-query'

import { POLLING_INTERVALS } from '@/app/config/constants'
import { adminApi, fraudApi } from '@/services/api'
import type { ApiClientError, FraudFilterParams } from '@/types'

export function useAdminOverviewQuery(enablePolling = true) {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminApi.getOverviewMetrics(),
    refetchInterval: enablePolling ? POLLING_INTERVALS.STANDARD_DASHBOARD_MS : false,
  })
}

export function useFraudAlertsQuery(
  params?: FraudFilterParams,
  enablePolling = true,
) {
  return useQuery<never, ApiClientError>({
    queryKey: ['admin', 'fraud-alerts', params],
    queryFn: async () => {
      await fraudApi.listAlerts(params)
      throw new Error('Unreachable')
    },
    retry: false,
    refetchInterval: enablePolling ? POLLING_INTERVALS.FRAUD_ALERTS_MS : false,
  })
}

export function useFraudAlertDetailQuery(alertId: string) {
  return useQuery<never, ApiClientError>({
    queryKey: ['admin', 'fraud-alert', alertId],
    queryFn: async () => {
      await fraudApi.getAlertById(alertId)
      throw new Error('Unreachable')
    },
    enabled: Boolean(alertId),
    retry: false,
  })
}

export function useReviewFraudAlertMutation() {
  return useMutation({
    mutationFn: ({
      alertId,
      decision,
    }: {
      alertId: string
      decision: 'REVIEWED' | 'APPROVED' | 'REJECTED'
    }) => fraudApi.reviewAlert(alertId, decision),
  })
}

export function useAdminCustomersQuery() {
  return useQuery<never, ApiClientError>({
    queryKey: ['admin', 'customers'],
    queryFn: async () => {
      await adminApi.listCustomers()
      throw new Error('Unreachable')
    },
    retry: false,
  })
}

export function useAdminAuditLogsQuery() {
  return useQuery<never, ApiClientError>({
    queryKey: ['admin', 'audit-logs'],
    queryFn: async () => {
      await adminApi.listAuditLogs()
      throw new Error('Unreachable')
    },
    retry: false,
  })
}
