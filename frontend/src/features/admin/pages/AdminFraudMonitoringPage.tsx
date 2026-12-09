import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Ban,
  Eye,
  Loader2,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import {
  PageHeader,
  RiskLevelBadge,
  TransactionStatusBadge,
} from '@/components/common'
import { ApiBoundaryBanner, ConfirmDialog } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useBlockAccountMutation,
  useFraudAlertsQuery,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import { transactionApi } from '@/services/api'
import type {
  ApiClientError,
  FraudAlert,
  RiskLevel,
  TransactionResponse,
} from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

function classifyTransactionAsAlert(tx: TransactionResponse): FraudAlert {
  const isFlagged = tx.status === 'FLAGGED'
  const isPendingOtp = tx.status === 'PENDING_VERIFICATION'
  const isFailed = tx.status === 'FAILED'

  const riskLevel: RiskLevel = isFlagged
    ? 'CRITICAL'
    : isPendingOtp
      ? 'HIGH'
      : isFailed
        ? 'MEDIUM'
        : 'LOW'

  const riskScore = isFlagged
    ? 92
    : isPendingOtp
      ? 74
      : isFailed
        ? 48
        : 12

  return {
    alertId: `ALT-${tx.id.slice(0, 8).toUpperCase()}`,
    transactionId: tx.id,
    senderAccountNumber: tx.senderAccountNumber,
    receiverAccountNumber: tx.receiverAccountNumber,
    amount: Number(tx.amount),
    riskScore,
    riskLevel,
    detectionReason:
      tx.failureReason ||
      (isPendingOtp
        ? 'Velocity / anomaly threshold triggered 2FA OTP challenge'
        : isFlagged
          ? 'Failed OTP verification or automated fraud trigger'
          : 'Cleared standard risk scoring'),
    status: tx.status,
    createdAt: tx.createdAt,
  }
}

export function AdminFraudMonitoringPage() {
  useDocumentTitle('Fraud Monitoring')
  const fraudAlertsQuery = useFraudAlertsQuery(undefined, true)
  const blockAccountMutation = useBlockAccountMutation()

  const [inspectInput, setInspectInput] = useState('')
  const [inspecting, setInspecting] = useState(false)
  const [inspectedAlerts, setInspectedAlerts] = useState<FraudAlert[]>([])

  const [riskFilter, setRiskFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [searchFilter, setSearchFilter] = useState('')
  const [accountToBlock, setAccountToBlock] = useState<string | null>(null)

  const handleInspectAccountOrTx = async (event: React.FormEvent) => {
    event.preventDefault()
    const query = inspectInput.trim()
    if (!query) return

    setInspecting(true)
    try {
      // Try account history if numeric, or transaction by ID
      if (/^\d{8,16}$/.test(query)) {
        const list = await transactionApi.getAccountHistory(query)
        setInspectedAlerts(list.map(classifyTransactionAsAlert))
        toast.success(`Inspected ${list.length} transactions for ${query}`)
      } else {
        const tx = await transactionApi.getTransaction(query)
        setInspectedAlerts([classifyTransactionAsAlert(tx)])
        toast.success(`Loaded transaction ${tx.id}`)
      }
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Lookup failed.')
    } finally {
      setInspecting(false)
    }
  }

  const filteredAlerts = useMemo(() => {
    return inspectedAlerts.filter((alert) => {
      if (riskFilter !== 'ALL' && alert.riskLevel !== riskFilter) return false
      if (statusFilter !== 'ALL' && alert.status !== statusFilter) return false
      if (minAmount && alert.amount < Number(minAmount)) return false
      if (maxAmount && alert.amount > Number(maxAmount)) return false
      return true
    })
  }, [inspectedAlerts, riskFilter, statusFilter, minAmount, maxAmount])

  const counts = useMemo(() => {
    return {
      critical: inspectedAlerts.filter((a) => a.riskLevel === 'CRITICAL').length,
      high: inspectedAlerts.filter((a) => a.riskLevel === 'HIGH').length,
      medium: inspectedAlerts.filter((a) => a.riskLevel === 'MEDIUM').length,
      low: inspectedAlerts.filter((a) => a.riskLevel === 'LOW').length,
      flagged: inspectedAlerts.filter((a) => a.status === 'FLAGGED').length,
      pendingOtp: inspectedAlerts.filter(
        (a) => a.status === 'PENDING_VERIFICATION',
      ).length,
    }
  }, [inspectedAlerts])

  const handleConfirmBlock = async () => {
    if (!accountToBlock) return
    try {
      await blockAccountMutation.mutateAsync(accountToBlock)
      toast.success(`Account ${accountToBlock} has been BLOCKED.`)
      setAccountToBlock(null)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Failed to block account.')
    }
  }

  const columns: ColumnDef<FraudAlert, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'alertId',
        header: 'Alert ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {row.original.alertId}
          </span>
        ),
      },
      {
        accessorKey: 'transactionId',
        header: 'Transaction ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {row.original.transactionId.slice(0, 12)}…
          </span>
        ),
      },
      {
        accessorKey: 'senderAccountNumber',
        header: 'Sender',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.senderAccountNumber}
          </span>
        ),
      },
      {
        accessorKey: 'receiverAccountNumber',
        header: 'Receiver',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.receiverAccountNumber}
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: 'riskScore',
        header: 'Score',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold tabular-nums">
            {row.original.riskScore}/100
          </span>
        ),
      },
      {
        accessorKey: 'riskLevel',
        header: 'Risk Level',
        cell: ({ row }) => <RiskLevelBadge level={row.original.riskLevel} />,
      },
      {
        accessorKey: 'detectionReason',
        header: 'Reason',
        cell: ({ row }) => (
          <span className="max-w-[200px] truncate block text-xs text-[var(--text-secondary)]">
            {row.original.detectionReason}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <TransactionStatusBadge status={row.original.status} />
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => (
          <span className="text-xs text-[var(--text-muted)]">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" asChild>
              <Link to={`/admin/fraud/${row.original.transactionId}`}>
                <Eye className="h-3.5 w-3.5" />
                View
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-[var(--status-critical)] hover:bg-[var(--status-critical-bg)]"
              onClick={(e) => {
                e.stopPropagation()
                setAccountToBlock(row.original.senderAccountNumber)
              }}
            >
              <Ban className="h-3.5 w-3.5" />
              Block
            </Button>
          </div>
        ),
      },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Fraud Monitoring & Risk Triage"
          description="Monitor flagged transfers, OTP challenges, velocity breaches, and execute account freeze controls."
          badge={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-critical)]">
              <ShieldAlert className="h-3.5 w-3.5" />
              Risk Operations
            </span>
          }
        />

        {fraudAlertsQuery.error && (
          <ApiBoundaryBanner
            error={fraudAlertsQuery.error}
            endpointLabel="GET /api/v1/fraud/alerts"
            expectedContract="ApiResponse<FraudAlert[]> (Kafka-only in fraud-detection-service; use inspector below for live transaction risk triage)"
          />
        )}

        {/* Risk Overview Summary */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Critical', value: counts.critical, tone: 'text-[var(--status-critical)]' },
            { label: 'High Risk', value: counts.high, tone: 'text-[var(--status-critical)]' },
            { label: 'Medium Risk', value: counts.medium, tone: 'text-[var(--status-warning)]' },
            { label: 'Low Risk', value: counts.low, tone: 'text-[var(--status-success)]' },
            { label: 'Flagged', value: counts.flagged, tone: 'text-[var(--status-critical)]' },
            { label: 'OTP Pending', value: counts.pendingOtp, tone: 'text-[var(--status-warning)]' },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {item.label}
                </p>
                <p className={`mt-1 text-2xl font-semibold tabular-nums ${item.tone}`}>
                  {item.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Live Inspector + Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Live Risk Queue &amp; Transaction Inspector
            </CardTitle>
            <CardDescription>
              Inspect an Account Number or Transaction ID via Transaction
              Service to triage real transactions and block compromised
              accounts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleInspectAccountOrTx}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={inspectInput}
                  onChange={(e) => setInspectInput(e.target.value)}
                  placeholder="Enter 12-digit Account Number or Transaction UUID..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" disabled={inspecting}>
                {inspecting && <Loader2 className="h-4 w-4 animate-spin" />}
                Inspect Transactions
              </Button>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <Select
                aria-label="Filter by risk level"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
              >
                <option value="ALL">All Risk Levels</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </Select>

              <Select
                aria-label="Filter by transaction status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="FLAGGED">FLAGGED</option>
                <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="FAILED">FAILED</option>
              </Select>

              <Input
                type="number"
                placeholder="Min amount"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
              />

              <Input
                type="number"
                placeholder="Max amount"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
              />

              <Input
                placeholder="Filter table text..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={filteredAlerts}
          globalFilter={searchFilter}
          emptyTitle="No fraud alerts loaded"
          emptyDescription="Inspect an account number or transaction ID above to triage real transactions, or connect the Fraud Detection REST API."
        />

        <ConfirmDialog
          open={Boolean(accountToBlock)}
          onOpenChange={(open) => !open && setAccountToBlock(null)}
          destructive
          loading={blockAccountMutation.isPending}
          title="Block Compromised Account"
          description={`Are you sure you want to set account ${accountToBlock ?? ''} to BLOCKED? All outbound transfers will be halted immediately via Account Service.`}
          confirmLabel="Block Account"
          onConfirm={handleConfirmBlock}
        />
      </div>
    </AdminLayout>
  )
}
