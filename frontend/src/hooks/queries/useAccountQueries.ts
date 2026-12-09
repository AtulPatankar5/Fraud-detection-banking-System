import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'

import { POLLING_INTERVALS } from '@/app/config/constants'
import { accountApi } from '@/services/api'
import { useAuthStore, useWorkspaceStore } from '@/store'
import type { ApiClientError, CreateAccountRequest } from '@/types'

export const accountQueryKeys = {
  all: ['accounts'] as const,
  summary: (userId?: number) => ['accounts', 'summary', userId] as const,
  detail: (accountNumber: string) =>
    ['accounts', 'detail', accountNumber] as const,
  dashboard: (accountNumber: string) =>
    ['accounts', 'dashboard', accountNumber] as const,
  notificationDashboard: (accountNumber: string) =>
    ['accounts', 'notification-dashboard', accountNumber] as const,
  report: (reportId: string) => ['accounts', 'report', reportId] as const,
}

export function useAccountSummaryQuery(enablePolling = true) {
  const userId = useAuthStore((state) => state.user?.userId)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  return useQuery({
    queryKey: accountQueryKeys.summary(userId),
    queryFn: () => accountApi.getDashboardSummary(),
    enabled: isAuthenticated,
    refetchInterval: enablePolling ? POLLING_INTERVALS.STANDARD_DASHBOARD_MS : false,
  })
}

const EMPTY_ACCOUNT_NUMBERS: string[] = []

export function useKnownAccountsQueries() {
  const user = useAuthStore((state) => state.user)
  const userKey = user ? String(user.userId) : 'anon'
  const accountNumbers = useWorkspaceStore(
    (state) => state.knownAccountNumbers[userKey] ?? EMPTY_ACCOUNT_NUMBERS,
  )

  return useQueries({
    queries: accountNumbers.map((accountNumber) => ({
      queryKey: accountQueryKeys.detail(accountNumber),
      queryFn: () => accountApi.getAccountByNumber(accountNumber),
      enabled: Boolean(user && accountNumber),
      retry: 1,
    })),
  })
}

export function useAccountDetailQuery(accountNumber: string | null) {
  return useQuery({
    queryKey: accountQueryKeys.detail(accountNumber ?? ''),
    queryFn: () => accountApi.getAccountByNumber(accountNumber!),
    enabled: Boolean(accountNumber),
  })
}

export function useAccountTransactionDashboardQuery(
  accountNumber: string | null,
  enablePolling = false,
) {
  return useQuery({
    queryKey: accountQueryKeys.dashboard(accountNumber ?? ''),
    queryFn: () => accountApi.getAccountTransactionDashboard(accountNumber!),
    enabled: Boolean(accountNumber),
    refetchInterval: enablePolling ? POLLING_INTERVALS.STANDARD_DASHBOARD_MS : false,
  })
}

export function useCreateAccountMutation() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const addKnownAccountNumber = useWorkspaceStore(
    (state) => state.addKnownAccountNumber,
  )

  return useMutation({
    mutationFn: (payload: CreateAccountRequest) =>
      accountApi.createAccount(payload),
    onSuccess: (created) => {
      if (user) {
        addKnownAccountNumber(String(user.userId), created.accountNumber)
      }
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.all })
    },
  })
}

export function useBlockAccountMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (accountNumber: string) =>
      accountApi.blockAccount(accountNumber),
    onSuccess: (_data, accountNumber) => {
      void queryClient.invalidateQueries({
        queryKey: accountQueryKeys.detail(accountNumber),
      })
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.all })
    },
  })
}

export function useGenerateReportMutation() {
  const user = useAuthStore((state) => state.user)
  const addKnownReportId = useWorkspaceStore((state) => state.addKnownReportId)

  return useMutation({
    mutationFn: (requestedBy: string) => accountApi.generateReport(requestedBy),
    onSuccess: (report) => {
      if (user) {
        addKnownReportId(String(user.userId), report.id)
      }
    },
  })
}

export function useReportStatusQuery(reportId: string | null) {
  return useQuery({
    queryKey: accountQueryKeys.report(reportId ?? ''),
    queryFn: () => accountApi.getReportStatus(reportId!),
    enabled: Boolean(reportId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'PENDING' || status === 'PROCESSING') {
        return POLLING_INTERVALS.REPORT_STATUS_MS
      }
      return false
    },
  })
}

export function useListAllAccountsQuery() {
  return useQuery<never, ApiClientError>({
    queryKey: ['accounts', 'admin-list'],
    queryFn: async () => {
      await accountApi.listAccounts()
      throw new Error('Unreachable')
    },
    retry: false,
  })
}
