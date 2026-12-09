import { useEffect, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Loader2, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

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
import { useDocumentTitle } from '@/hooks'
import { useListAllTransactionsQuery } from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import { transactionApi } from '@/services/api'
import type { ApiClientError, TransactionResponse } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

export function AdminTransactionsPage() {
  useDocumentTitle('Admin Transactions')
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''

  const listAllQuery = useListAllTransactionsQuery()

  const [lookupInput, setLookupInput] = useState(initialQuery)
  const [loadingLookup, setLoadingLookup] = useState(false)
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [tableFilter, setTableFilter] = useState('')
  const [selectedTx, setSelectedTx] = useState<TransactionResponse | null>(null)

  const performLookup = async (query: string) => {
    const trimmed = query.trim()
    if (!trimmed) return
    setLoadingLookup(true)
    try {
      if (/^\d{8,16}$/.test(trimmed)) {
        const list = await transactionApi.getAccountHistory(trimmed)
        setTransactions(list)
        toast.success(`Loaded ${list.length} transactions for ${trimmed}`)
      } else {
        const tx = await transactionApi.getTransaction(trimmed)
        setTransactions([tx])
        toast.success(`Loaded transaction ${tx.id}`)
      }
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Transaction lookup failed.')
    } finally {
      setLoadingLookup(false)
    }
  }

  useEffect(() => {
    if (!initialQuery) return
    let active = true
    const run = async () => {
      const trimmed = initialQuery.trim()
      if (!trimmed) return
      try {
        const result = /^\d{8,16}$/.test(trimmed)
          ? await transactionApi.getAccountHistory(trimmed)
          : [await transactionApi.getTransaction(trimmed)]
        if (active) {
          setTransactions(result)
        }
      } catch (err) {
        const apiError = err as ApiClientError
        if (active) {
          toast.error(apiError.message || 'Transaction lookup failed.')
        }
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [initialQuery])

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false
      return true
    })
  }, [transactions, statusFilter])

  const columns: ColumnDef<TransactionResponse, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'id',
        header: 'Transaction ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.id.slice(0, 12)}…</span>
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
            {formatCurrency(Number(row.original.amount))}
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
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedTx(row.original)
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Inspect
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Transaction Management"
          description="Search by Transaction ID or Account Number, filter statuses, and inspect SAGA timelines."
        />

        {listAllQuery.error && (
          <ApiBoundaryBanner
            error={listAllQuery.error}
            endpointLabel="GET /api/v1/transactions"
            expectedContract="ApiResponse<Page<TransactionResponse>> (use lookup bar below for GET /transactions/{id} or /account/{acc}/history)"
          />
        )}

        <Card>
          <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void performLookup(lookupInput)
              }}
              className="flex gap-2 sm:col-span-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Account number or Transaction ID..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" disabled={loadingLookup}>
                {loadingLookup && <Loader2 className="h-4 w-4 animate-spin" />}
                Lookup
              </Button>
            </form>

            <Input
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder="Filter loaded rows..."
            />

            <Select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
              <option value="FLAGGED">FLAGGED</option>
              <option value="FAILED">FAILED</option>
            </Select>
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={filtered}
          globalFilter={tableFilter}
          emptyTitle="No transactions loaded"
          emptyDescription="Lookup an Account Number or Transaction ID above to inspect real ledger records."
          onRowClick={(row) => setSelectedTx(row)}
        />

        <Dialog
          open={Boolean(selectedTx)}
          onOpenChange={(open) => !open && setSelectedTx(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Transaction Timeline</DialogTitle>
              <DialogDescription className="font-mono text-xs">
                {selectedTx?.id}
              </DialogDescription>
            </DialogHeader>
            {selectedTx && (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Status</span>
                  <TransactionStatusBadge status={selectedTx.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Amount</span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(Number(selectedTx.amount))}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Created</span>
                  <span>{formatDateTime(selectedTx.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Completed</span>
                  <span>{formatDateTime(selectedTx.completedAt)}</span>
                </div>
                {selectedTx.failureReason && (
                  <div className="rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] p-3 text-[var(--status-critical)]">
                    {selectedTx.failureReason}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  )
}
