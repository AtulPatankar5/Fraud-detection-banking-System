import { useMutation, useQuery } from '@tanstack/react-query'

import { POLLING_INTERVALS } from '@/app/config/constants'
import { notificationApi } from '@/services/api'
import type { ReprocessPaymentFailedPayload } from '@/services/api/notificationApi'
import type { ApiClientError } from '@/types'

export function useNotificationPreferencesQuery(email: string | undefined) {
  return useQuery({
    queryKey: ['notifications', 'preferences', email],
    queryFn: () => notificationApi.getPreferences(email!),
    enabled: Boolean(email),
    retry: false,
  })
}

export function useNotificationFeedQuery(enablePolling = true) {
  return useQuery<never, ApiClientError>({
    queryKey: ['notifications', 'feed'],
    queryFn: async () => {
      await notificationApi.listNotifications()
      throw new Error('Unreachable')
    },
    retry: false,
    refetchInterval: enablePolling ? POLLING_INTERVALS.NOTIFICATIONS_MS : false,
  })
}

export function useReprocessPaymentFailedMutation() {
  return useMutation({
    mutationFn: (payload: ReprocessPaymentFailedPayload) =>
      notificationApi.reprocessPaymentFailed(payload),
  })
}
