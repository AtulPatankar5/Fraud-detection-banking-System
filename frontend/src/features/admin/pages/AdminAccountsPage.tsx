import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Ban, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'

import { AccountStatusBadge, PageHeader } from '@/components/common'
import { ApiBoundaryBanner, ConfirmDialog } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import { Button, Card, CardContent, Input } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useBlockAccountMutation,
  useListAllAccountsQuery,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import { accountApi } from '@/services/api'
import type { AccountResponse, ApiClientError } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

export function AdminAccountsPage() {
  useDocumentTitle('Account Management')
  const listAllQuery = useListAllAccountsQuery()
  const blockMutation = useBlockAccountMutation()

  const [lookupNumber, setLookupNumber] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [inspectedAccounts, setInspectedAccounts] = useState<AccountResponse[]>(
    [],
  )
  const [accountToBlock, setAccountToBlock] = useState<string | null>(null)

  const handleLookup = async (event: React.FormEvent) => {
    event.preventDefault()
    const num = lookupNumber.trim()
    if (!num) return
    setLookingUp(true)
    try {
      const account = await accountApi.getAccountByNumber(num)
      setInspectedAccounts((prev) => [
        account,
        ...prev.filter((a) => a.accountNumber !== account.accountNumber),
      ])
      setLookupNumber('')
      toast.success(`Loaded account ${account.accountNumber}`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Account lookup failed.')
    } finally {
      setLookingUp(false)
    }
  }

  const handleConfirmBlock = async () => {
    if (!accountToBlock) return
    try {
      await blockMutation.mutateAsync(accountToBlock)
      setInspectedAccounts((prev) =>
        prev.map((acc) =>
          acc.accountNumber === accountToBlock
            ? { ...acc, accountStatus: 'BLOCKED' }
            : acc,
        ),
      )
      toast.success(`Account ${accountToBlock} blocked.`)
      setAccountToBlock(null)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Unable to block account.')
    }
  }

  const columns: ColumnDef<AccountResponse, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'accountNumber',
        header: 'Account Number',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {row.original.accountNumber}
          </span>
        ),
      },
      { accessorKey: 'accountType', header: 'Type' },
      { accessorKey: 'accountHolderName', header: 'Holder' },
      { accessorKey: 'email', header: 'Email' },
      {
        accessorKey: 'balance',
        header: 'Balance',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(Number(row.original.balance))}
          </span>
        ),
      },
      {
        accessorKey: 'accountStatus',
        header: 'Status',
        cell: ({ row }) => (
          <AccountStatusBadge status={row.original.accountStatus} />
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
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={row.original.accountStatus === 'BLOCKED'}
            className="text-[var(--status-critical)] hover:bg-[var(--status-critical-bg)]"
            onClick={() => setAccountToBlock(row.original.accountNumber)}
          >
            <Ban className="h-3.5 w-3.5" />
            Block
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
          title="Account Management"
          description="Inspect accounts by 12-digit number and enforce account freeze controls."
        />

        {listAllQuery.error && (
          <ApiBoundaryBanner
            error={listAllQuery.error}
            endpointLabel="GET /api/v1/accounts"
            expectedContract="ApiResponse<Page<AccountResponse>> (lookup individual accounts below via GET /accounts/{accountNumber})"
          />
        )}

        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleLookup} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={lookupNumber}
                  onChange={(e) => setLookupNumber(e.target.value)}
                  placeholder="Enter 12-digit account number to inspect or block..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" disabled={lookingUp}>
                {lookingUp && <Loader2 className="h-4 w-4 animate-spin" />}
                Lookup Account
              </Button>
            </form>
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={inspectedAccounts}
          emptyTitle="No accounts inspected yet"
          emptyDescription="Lookup an account number above or implement GET /api/v1/accounts for global listing."
        />

        <ConfirmDialog
          open={Boolean(accountToBlock)}
          onOpenChange={(open) => !open && setAccountToBlock(null)}
          destructive
          loading={blockMutation.isPending}
          title="Block Account"
          description={`Confirm blocking account ${accountToBlock ?? ''}? This executes PUT /api/v1/accounts/${accountToBlock ?? ''}/block.`}
          confirmLabel="Confirm Block"
          onConfirm={handleConfirmBlock}
        />
      </div>
    </AdminLayout>
  )
}
