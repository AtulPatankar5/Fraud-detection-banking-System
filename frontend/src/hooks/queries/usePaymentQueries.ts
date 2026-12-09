import { useMutation, useQuery } from '@tanstack/react-query'

import { paymentApi } from '@/services/api'
import type { ApiClientError, CreatePaymentRequest } from '@/types'

export function useCreatePaymentOrderMutation() {
  return useMutation({
    mutationFn: (payload: CreatePaymentRequest) =>
      paymentApi.createOrder(payload),
  })
}

export function useListPaymentsQuery() {
  return useQuery<never, ApiClientError>({
    queryKey: ['payments', 'list'],
    queryFn: async () => {
      await paymentApi.listPayments()
      throw new Error('Unreachable')
    },
    retry: false,
  })
}
