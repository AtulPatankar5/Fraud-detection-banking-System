import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileBarChart2,
  Landmark,
  Search,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import {
  StatusDistributionChart,
  VolumeAreaChart,
} from '@/components/charts'
import {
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
import { useDocumentTitle } from '@/hooks'
import { useAdminOverviewQuery } from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import { transactionApi } from '@/services/api'
import type { ApiClientError, TransactionResponse } from '@/types'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils'

export function AdminDashboardPage() {
  useDocumentTitle('Admin Overview')
  const overviewQuery = useAdminOverviewQuery(true)

  const [lookupAccount, setLookupAccount] = useState('')
  const [recentTransactions, setRecentTransactions] = useState<
    TransactionResponse[]
  >([])
  const [lookupLoading, setLookupLoading] = useState(false)

  const handleLoadAccountActivity = async (event: React.FormEvent) => {
    event.preventDefault()
    const acc = lookupAccount.trim()
    if (!acc) return
    setLookupLoading(true)
    try {
      const list = await transactionApi.getAccountHistory(acc)
      setRecentTransactions(list)
      toast.success(`Loaded ${list.length} transactions for ${maskAccountNumber(acc)}`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Unable to fetch transaction history.')
    } finally {
      setLookupLoading(false)
    }
  }

  const statusDistribution = useMemo(() => {
    if (recentTransactions.length === 0) return []
    const counts = {
      COMPLETED: 0,
      PROCESSING: 0,
      PENDING_VERIFICATION: 0,
      FLAGGED: 0,
      FAILED: 0,
    }
    for (const tx of recentTransactions) {
      if (tx.status in counts) {
        counts[tx.status as keyof typeof counts] += 1
      }
    }
    return [
      { name: 'Completed', value: counts.COMPLETED, color: '#16A34A' },
      { name: 'Processing', value: counts.PROCESSING, color: '#3B82F6' },
      {
        name: 'OTP Pending',
        value: counts.PENDING_VERIFICATION,
        color: '#D97706',
      },
      { name: 'Flagged', value: counts.FLAGGED, color: '#DC2626' },
      { name: 'Failed', value: counts.FAILED, color: '#64748B' },
    ]
  }, [recentTransactions])

  const volumeSeries = useMemo(() => {
    return recentTransactions.slice(0, 10).map((tx, idx) => ({
      label: `#${idx + 1}`,
      primary: Number(tx.amount),
      secondary: tx.status === 'FLAGGED' ? Number(tx.amount) : 0,
    }))
  }, [recentTransactions])

  const metrics = overviewQuery.data

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Operations & Fraud Overview"
          description="Global ledger posture, real-time account totals, and risk intelligence."
          badge={<StatusBadge variant="info" label="Live Gateway Connected" />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.ADMIN_FRAUD}>
                  <ShieldAlert className="h-4 w-4 text-[var(--status-critical)]" />
                  Fraud Queue
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link to={ROUTES.ADMIN_REPORTS}>
                  <FileBarChart2 className="h-4 w-4" />
                  CSV Reports
                </Link>
              </Button>
            </div>
          }
        />

        {overviewQuery.error && (
          <ApiBoundaryBanner
            error={overviewQuery.error as ApiClientError}
            endpointLabel="GET /api/v1/accounts/dashboard/summary"
            onRetry={() => void overviewQuery.refetch()}
          />
        )}

        {/* 8 Requested Enterprise KPI Cards */}
        {overviewQuery.isLoading ? (
          <KpiGridSkeleton count={8} />
        ) : (
          <section
            aria-label="Admin overview metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Accounts
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--status-info-bg)] text-[var(--admin-accent)]">
                  <Landmark className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tabular-nums">
                    {metrics?.totalAccounts ?? '—'}
                  </span>
                  {metrics && (
                    <Badge variant="success">
                      {metrics.activeAccounts} Active
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Live from Account Service
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Ledger Balance
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success)]">
                  <Activity className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {metrics
                    ? formatCurrency(Number(metrics.totalBalance ?? 0))
                    : '—'}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Live aggregate system liquidity
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Customers
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <Users className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">—</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Pending /api/v1/admin/overview
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Transactions
                </CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <Activity className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {recentTransactions.length > 0
                    ? recentTransactions.length
                    : '—'}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {recentTransactions.length > 0
                    ? 'From inspected account'
                    : 'Pending global stats API'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Total Tx Volume
                </CardDescription>
                <Badge variant="neutral">Pending API</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">—</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Requires global aggregation endpoint
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Successful Transfers
                </CardDescription>
                <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {recentTransactions.length > 0
                    ? recentTransactions.filter((t) => t.status === 'COMPLETED')
                        .length
                    : '—'}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  COMPLETED settlement status
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Failed Transfers
                </CardDescription>
                <XCircle className="h-4 w-4 text-[var(--status-critical)]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {recentTransactions.length > 0
                    ? recentTransactions.filter((t) => t.status === 'FAILED')
                        .length
                    : '—'}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  FAILED SAGA / balance checks
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium uppercase tracking-wider">
                  Flagged &amp; Fraud Rate
                </CardDescription>
                <AlertTriangle className="h-4 w-4 text-[var(--status-critical)]" />
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tabular-nums">
                    {recentTransactions.length > 0
                      ? recentTransactions.filter((t) => t.status === 'FLAGGED')
                          .length
                      : '—'}
                  </span>
                  <Badge variant="critical">Risk</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Pending Fraud Service REST API
                </p>
              </CardContent>
            </Card>
          </section>
        )}

        {/* Live Account Activity Inspector */}
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Account Activity &amp; Risk Telemetry Inspector
              </CardTitle>
              <CardDescription>
                Query any 12-digit account number via{' '}
                <code>GET /api/v1/transactions/account/&#123;acc&#125;/history</code>{' '}
                to populate live charts and recent activity below.
              </CardDescription>
            </div>
            <form onSubmit={handleLoadAccountActivity} className="flex gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={lookupAccount}
                  onChange={(e) => setLookupAccount(e.target.value)}
                  placeholder="Account number..."
                  className="h-9 w-52 pl-8 text-xs"
                />
              </div>
              <Button type="submit" size="sm" disabled={lookupLoading}>
                {lookupLoading ? 'Loading...' : 'Inspect'}
              </Button>
            </form>
          </CardHeader>
        </Card>

        {/* Financial Charts Row */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <VolumeAreaChart
              title="Transaction Volume & Flagged Spike"
              description="Live series from inspected account history (no synthetic numbers)."
              data={volumeSeries}
              primaryLabel="Transfer Amount"
              secondaryLabel="Flagged Amount"
            />
          </div>
          <StatusDistributionChart
            title="Transaction Status Distribution"
            description="Completed vs Processing, OTP Pending, Flagged & Failed."
            data={statusDistribution}
          />
        </section>

        {/* Recent Transactions & Latest System Activity */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Transactions</CardTitle>
              <CardDescription>
                Latest entries from the inspected account ledger.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentTransactions.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Enter an account number above or open the Transactions module
                  to inspect ledger activity.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-default)]">
                  {recentTransactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-medium">
                          {maskAccountNumber(tx.senderAccountNumber)} →{' '}
                          {maskAccountNumber(tx.receiverAccountNumber)}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          {formatDateTime(tx.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(Number(tx.amount))}
                        </span>
                        <TransactionStatusBadge status={tx.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Backend Integration Status
              </CardTitle>
              <CardDescription>
                Live API Gateway coverage across microservices.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="font-medium">
                  Auth, Account, Transaction, Payment
                </span>
                <StatusBadge variant="success" label="Routed via :8080" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="font-medium">
                  Fraud Detection REST Analytics
                </span>
                <StatusBadge variant="warning" label="Kafka-Only (Pending REST)" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="font-medium">
                  Admin Global Aggregations &amp; Audit Logs
                </span>
                <StatusBadge variant="warning" label="Pending Backend API" />
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </AdminLayout>
  )
}
