import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  CreditCard,
  Landmark,
  Search,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import { VolumeAreaChart, type TimeSeriesPoint } from '@/components/charts'
import {
  AccountStatusBadge,
  EmptyState,
  PageHeader,
  StatusBadge,
  TransactionStatusBadge,
} from '@/components/common'
import { ApiBoundaryBanner, KpiGridSkeleton } from '@/components/feedback'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui'
import { CreateAccountDialog } from '@/features/customer/components/CreateAccountDialog'
import { useDocumentTitle } from '@/hooks'
import {
  useAccountSummaryQuery,
  useAccountTransactionDashboardQuery,
  useKnownAccountsQueries,
} from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { accountApi } from '@/services/api'
import { useAuthStore, useWorkspaceStore } from '@/store'
import type { AccountResponse, ApiClientError } from '@/types'
import { formatCurrency, formatShortDate, maskAccountNumber } from '@/utils'

export function CustomerDashboardPage() {
  useDocumentTitle('Customer Dashboard')
  const user = useAuthStore((state) => state.user)
  const userKey = user ? String(user.userId) : 'anon'

  const activeAccountNumber = useWorkspaceStore(
    (state) => state.activeAccountNumber,
  )
  const setActiveAccountNumber = useWorkspaceStore(
    (state) => state.setActiveAccountNumber,
  )
  const addKnownAccountNumber = useWorkspaceStore(
    (state) => state.addKnownAccountNumber,
  )

  const [lookupInput, setLookupInput] = useState('')
  const [lookingUp, setLookingUp] = useState(false)

  const summaryQuery = useAccountSummaryQuery(true)
  const knownAccountQueries = useKnownAccountsQueries()
  const accounts = useMemo(
    () =>
      knownAccountQueries
        .map((q) => q.data)
        .filter((item): item is AccountResponse => Boolean(item)),
    [knownAccountQueries],
  )

  const selectedAccount =
    accounts.find((a) => a.accountNumber === activeAccountNumber) ?? accounts[0]

  const txDashboardQuery = useAccountTransactionDashboardQuery(
    selectedAccount?.accountNumber ?? null,
    true,
  )

  const monthlySpendingSeries: TimeSeriesPoint[] = useMemo(() => {
    const txs = txDashboardQuery.data?.transactions ?? []
    if (txs.length === 0) return []

    const grouped = new Map<string, number>()
    for (const tx of txs) {
      const label = formatShortDate(tx.createdAt)
      grouped.set(label, (grouped.get(label) ?? 0) + Number(tx.amount))
    }
    return Array.from(grouped.entries()).map(([label, primary]) => ({
      label,
      primary,
    }))
  }, [txDashboardQuery.data])

  const handleLinkAccount = async (event: React.FormEvent) => {
    event.preventDefault()
    const number = lookupInput.trim()
    if (!number) return

    setLookingUp(true)
    try {
      const account = await accountApi.getAccountByNumber(number)
      addKnownAccountNumber(userKey, account.accountNumber)
      setActiveAccountNumber(account.accountNumber)
      setLookupInput('')
      toast.success(`Linked account ${maskAccountNumber(account.accountNumber)}`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Account not found or access denied.')
    } finally {
      setLookingUp(false)
    }
  }

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user?.fullName ?? 'Account Holder'}`}
          description="Live account overview, recent transfers, and fraud-protected banking controls."
          badge={<StatusBadge variant="success" label="Verified Session" />}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <CreateAccountDialog
                onCreated={(created) =>
                  setActiveAccountNumber(created.accountNumber)
                }
              />
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.USER_TRANSFER}>
                  <Send className="h-4 w-4" />
                  Transfer Money
                </Link>
              </Button>
            </div>
          }
        />

        {summaryQuery.error && (
          <ApiBoundaryBanner
            error={summaryQuery.error as ApiClientError}
            endpointLabel="GET /api/v1/accounts/dashboard/summary"
            onRetry={() => void summaryQuery.refetch()}
          />
        )}

        {/* Summary KPI Cards */}
        {summaryQuery.isLoading ? (
          <KpiGridSkeleton count={3} />
        ) : (
          <section
            aria-label="Account summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Balance
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]">
                  <Wallet className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tracking-tight tabular-nums">
                  {summaryQuery.data
                    ? formatCurrency(Number(summaryQuery.data.totalBalance ?? 0))
                    : '—'}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Aggregated across your accounts
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Account Count
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <Landmark className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {summaryQuery.data?.totalAccounts ?? '—'}
                  </span>
                  {summaryQuery.data && (
                    <Badge variant="customer">
                      {summaryQuery.data.activeAccounts} Active
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Live count from Account Service
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Fraud Protection
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success)]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold tracking-tight">
                  Active Monitoring
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Velocity, spike &amp; step-up 2FA OTP enabled
                </p>
              </CardContent>
            </Card>
          </section>
        )}

        {/* Account Cards + Lookup Bar */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Your Accounts
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Open a new account or link an existing 12-digit account number
                owned by your profile.
              </p>
            </div>
            <form onSubmit={handleLinkAccount} className="flex gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Enter account number..."
                  className="h-9 w-52 pl-8 text-xs"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={lookingUp}
              >
                {lookingUp ? 'Loading...' : 'Load Account'}
              </Button>
            </form>
          </div>

          {accounts.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No accounts linked in this workspace yet"
              description="Open a new account above or enter one of your existing 12-digit account numbers to view balances and recent activity."
              action={
                <CreateAccountDialog
                  onCreated={(created) =>
                    setActiveAccountNumber(created.accountNumber)
                  }
                />
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {accounts.map((account) => {
                const isSelected =
                  selectedAccount?.accountNumber === account.accountNumber
                return (
                  <Card
                    key={account.accountNumber}
                    onClick={() =>
                      setActiveAccountNumber(account.accountNumber)
                    }
                    className={`cursor-pointer overflow-hidden transition-all ${
                      isSelected
                        ? 'border-[var(--customer-accent)] ring-2 ring-[var(--customer-accent)]/15'
                        : 'hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-[var(--customer-accent)]"
                    />
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                      <div className="space-y-1">
                        <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                          {account.accountType}
                        </CardDescription>
                        <CardTitle className="text-2xl font-semibold tabular-nums">
                          {formatCurrency(Number(account.balance))}
                        </CardTitle>
                      </div>
                      <AccountStatusBadge status={account.accountStatus} />
                    </CardHeader>
                    <CardContent className="flex items-center justify-between border-t border-[var(--border-default)] bg-[var(--bg-subtle)]/40 py-3">
                      <div>
                        <p className="font-mono text-xs font-medium text-[var(--text-secondary)]">
                          {maskAccountNumber(account.accountNumber)}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Daily limit:{' '}
                          {formatCurrency(
                            Number(account.dailyTransactionLimit ?? 0),
                          )}
                        </p>
                      </div>
                      <Link
                        to={ROUTES.USER_ACCOUNTS}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--customer-accent)] hover:underline"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* Charts + Recent Activity + Notifications */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <VolumeAreaChart
              title="Account Activity Trend"
              description={
                selectedAccount
                  ? `Transfer activity for ${maskAccountNumber(selectedAccount.accountNumber)}`
                  : 'Select or load an account to inspect activity.'
              }
              data={monthlySpendingSeries}
              primaryLabel="Amount"
              primaryColor="#059669"
              emptyTitle="No transaction points to chart"
              emptyDescription="Once transfers are recorded on your selected account, daily volume appears here."
            />
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Bell className="h-4 w-4 text-[var(--customer-accent)]" />
                  Notifications &amp; Quick Links
                </CardTitle>
              </div>
              <CardDescription>
                Real-time alerts &amp; common banking actions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="customer" size="sm" asChild>
                  <Link to={ROUTES.USER_TRANSFER}>Send Money</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={ROUTES.USER_TRANSACTIONS}>History</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={ROUTES.USER_ACCOUNTS}>Accounts</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={ROUTES.USER_NOTIFICATIONS}>Preferences</Link>
                </Button>
              </div>

              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Recent Transactions
                </p>
                {txDashboardQuery.data?.transactions &&
                txDashboardQuery.data.transactions.length > 0 ? (
                  <div className="mt-2.5 space-y-2">
                    {txDashboardQuery.data.transactions
                      .slice(0, 4)
                      .map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-2 border-b border-[var(--border-default)] pb-2 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                              To {maskAccountNumber(tx.receiverAccountNumber)}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {formatShortDate(tx.createdAt)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-semibold tabular-nums">
                              {formatCurrency(Number(tx.amount))}
                            </p>
                            <TransactionStatusBadge status={tx.status} />
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    No recent transactions for the selected account.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </CustomerLayout>
  )
}
