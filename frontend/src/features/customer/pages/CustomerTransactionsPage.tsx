import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Search } from 'lucide-react'

import { PageHeader, TransactionStatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
} from '@/components/ui'
import { OtpVerificationCard } from '@/features/customer/components/OtpVerificationCard'
import { useDocumentTitle } from '@/hooks'
import {
  useAccountTransactionHistoryQuery,
  useKnownAccountsQueries,
} from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { useWorkspaceStore } from '@/store'
import type {
  AccountResponse,
  ApiClientError,
  TransactionResponse,
} from '@/types'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils'

export function CustomerTransactionsPage() {
  useDocumentTitle('Transaction History')
  const knownQueries = useKnownAccountsQueries()
  const accounts = useMemo(
    () =>
      knownQueries
        .map((q) => q.data)
        .filter((item): item is AccountResponse => Boolean(item)),
    [knownQueries],
  )
  const activeAccountNumber = useWorkspaceStore(
    (state) => state.activeAccountNumber,
  )

  const [selectedAccount, setSelectedAccount] = useState<string>(
    activeAccountNumber ?? accounts[0]?.accountNumber ?? '',
  )
  const [manualAccount, setManualAccount] = useState('')
  const [searchFilter, setSearchFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [selectedTx, setSelectedTx] = useState<TransactionResponse | null>(null)

  const effectiveAccount = selectedAccount || accounts[0]?.accountNumber || ''
  const historyQuery = useAccountTransactionHistoryQuery(
    effectiveAccount || null,
    true,
  )

  const filteredData = useMemo(() => {
    const raw = historyQuery.data ?? []
    return raw.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false
      return true
    })
  }, [historyQuery.data, statusFilter])

  const columns: ColumnDef<TransactionResponse, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'id',
        header: 'Transaction ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {row.original.id.slice(0, 12)}…
          </span>
        ),
      },
      {
        accessorKey: 'senderAccountNumber',
        header: 'Sender',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {maskAccountNumber(row.original.senderAccountNumber)}
          </span>
        ),
      },
      {
        accessorKey: 'receiverAccountNumber',
        header: 'Receiver',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {maskAccountNumber(row.original.receiverAccountNumber)}
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(Number(row.original.amount))}
          </span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => (
          <span className="text-xs text-[var(--text-muted)]">
            {formatDateTime(row.original.createdAt)}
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
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span className="max-w-[180px] truncate block text-xs text-[var(--text-secondary)]">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedTx(row.original)
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <PageHeader
          title="Transactions"
          description="Search, filter, and inspect ledger transfers or complete pending OTP verifications."
        />

        <Card>
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            {accounts.length > 0 ? (
              <Select
                aria-label="Select account"
                value={effectiveAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
              >
                {accounts.map((acc) => (
                  <option key={acc.accountNumber} value={acc.accountNumber}>
                    {acc.accountType} ({maskAccountNumber(acc.accountNumber)})
                  </option>
                ))}
              </Select>
            ) : (
              <div className="flex gap-2">
                <Input
                  placeholder="Account number..."
                  value={manualAccount}
                  onChange={(e) => setManualAccount(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedAccount(manualAccount.trim())}
                >
                  Load
                </Button>
              </div>
            )}

            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search ID, receiver, or description..."
                className="pl-9"
              />
            </div>

            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
              <option value="PENDING">PENDING</option>
              <option value="FLAGGED">FLAGGED</option>
              <option value="FAILED">FAILED</option>
            </Select>
          </CardContent>
        </Card>

        {historyQuery.error && (
          <ApiBoundaryBanner
            error={historyQuery.error as ApiClientError}
            endpointLabel={`GET /api/v1/transactions/account/${effectiveAccount}/history`}
            onRetry={() => void historyQuery.refetch()}
          />
        )}

        <DataTable
          columns={columns}
          data={filteredData}
          isLoading={historyQuery.isLoading}
          globalFilter={searchFilter}
          emptyTitle="No transactions found"
          emptyDescription={
            effectiveAccount
              ? 'No transactions match your current filter for this account.'
              : 'Select or load an account to inspect transaction history.'
          }
          onRowClick={(row) => setSelectedTx(row)}
        />

        <Dialog
          open={Boolean(selectedTx)}
          onOpenChange={(open) => !open && setSelectedTx(null)}
        >
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Transaction Details</DialogTitle>
              <DialogDescription>
                Reference {selectedTx?.referenceNumber ?? selectedTx?.id}
              </DialogDescription>
            </DialogHeader>
            {selectedTx && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3.5 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)]">Status</span>
                    <div className="mt-1">
                      <TransactionStatusBadge status={selectedTx.status} />
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Amount</span>
                    <p className="mt-1 text-sm font-semibold tabular-nums">
                      {formatCurrency(Number(selectedTx.amount))}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Sender</span>
                    <p className="font-mono">{selectedTx.senderAccountNumber}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Receiver</span>
                    <p className="font-mono">
                      {selectedTx.receiverAccountNumber}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Created</span>
                    <p>{formatDateTime(selectedTx.createdAt)}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Completed</span>
                    <p>{formatDateTime(selectedTx.completedAt)}</p>
                  </div>
                </div>

                {selectedTx.status === 'PENDING_VERIFICATION' && (
                  <OtpVerificationCard
                    transaction={selectedTx}
                    onUpdated={(updated) => {
                      setSelectedTx(updated)
                      void historyQuery.refetch()
                    }}
                  />
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </CustomerLayout>
  )
}
