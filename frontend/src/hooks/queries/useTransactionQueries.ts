import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { POLLING_INTERVALS } from '@/app/config/constants'
import { transactionApi } from '@/services/api'
import type { ApiClientError, TransferRequest } from '@/types'
import { accountQueryKeys } from './useAccountQueries'

export const transactionQueryKeys = {
  all: ['transactions'] as const,
  detail: (txId: string) => ['transactions', 'detail', txId] as const,
  accountHistory: (accountNumber: string) =>
    ['transactions', 'history', accountNumber] as const,
  adminList: ['transactions', 'admin-list'] as const,
}

export function useTransactionStatusQuery(
  transactionId: string | null,
  enablePolling = true,
) {
  return useQuery({
    queryKey: transactionQueryKeys.detail(transactionId ?? ''),
    queryFn: () => transactionApi.getTransaction(transactionId!),
    enabled: Boolean(transactionId),
    refetchInterval: (query) => {
      if (!enablePolling) return false
      const status = query.state.data?.status
      if (status === 'PENDING' || status === 'PROCESSING') {
        return POLLING_INTERVALS.FAST_TRANSACTION_MS
      }
      return false
    },
  })
}

export function useAccountTransactionHistoryQuery(
  accountNumber: string | null,
  enablePolling = true,
) {
  return useQuery({
    queryKey: transactionQueryKeys.accountHistory(accountNumber ?? ''),
    queryFn: () => transactionApi.getAccountHistory(accountNumber!),
    enabled: Boolean(accountNumber),
    refetchInterval: enablePolling ? POLLING_INTERVALS.STANDARD_DASHBOARD_MS : false,
  })
}

export function useInitiateTransferMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: TransferRequest) =>
      transactionApi.initiateTransfer(payload),
    onSuccess: (tx) => {
      void queryClient.invalidateQueries({
        queryKey: transactionQueryKeys.accountHistory(tx.senderAccountNumber),
      })
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.all })
    },
  })
}

export function useVerifyOtpMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ transactionId, otp }: { transactionId: string; otp: string }) =>
      transactionApi.verifyOtp(transactionId, otp),
    onSuccess: (tx) => {
      void queryClient.invalidateQueries({
        queryKey: transactionQueryKeys.detail(tx.id),
      })
      void queryClient.invalidateQueries({
        queryKey: transactionQueryKeys.accountHistory(tx.senderAccountNumber),
      })
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.all })
    },
  })
}

export function useResendOtpMutation() {
  return useMutation({
    mutationFn: (transactionId: string) =>
      transactionApi.resendOtp(transactionId),
  })
}

export function useListAllTransactionsQuery() {
  return useQuery<never, ApiClientError>({
    queryKey: transactionQueryKeys.adminList,
    queryFn: async () => {
      await transactionApi.listAllTransactions()
      throw new Error('Unreachable')
    },
    retry: false,
  })
}
