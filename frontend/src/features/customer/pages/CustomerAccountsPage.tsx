import { useMemo, useState } from 'react'
import { CreditCard, Loader2, Search, Wallet } from 'lucide-react'
import { toast } from 'sonner'

import {
  AccountStatusBadge,
  EmptyState,
  PageHeader,
} from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@/components/ui'
import { CreateAccountDialog } from '@/features/customer/components/CreateAccountDialog'
import { useDocumentTitle } from '@/hooks'
import {
  useAccountTransactionDashboardQuery,
  useCreatePaymentOrderMutation,
  useKnownAccountsQueries,
} from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { accountApi } from '@/services/api'
import { useAuthStore, useWorkspaceStore } from '@/store'
import type { AccountResponse, ApiClientError } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

export function CustomerAccountsPage() {
  useDocumentTitle('My Accounts')
  const user = useAuthStore((state) => state.user)
  const userKey = user ? String(user.userId) : 'anon'

  const addKnownAccountNumber = useWorkspaceStore(
    (state) => state.addKnownAccountNumber,
  )
  const knownQueries = useKnownAccountsQueries()
  const accounts = useMemo(
    () =>
      knownQueries
        .map((q) => q.data)
        .filter((item): item is AccountResponse => Boolean(item)),
    [knownQueries],
  )

  const [lookupNumber, setLookupNumber] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [detailAccountNumber, setDetailAccountNumber] = useState<string | null>(
    null,
  )
  const [depositAccountNumber, setDepositAccountNumber] = useState<
    string | null
  >(null)
  const [depositAmount, setDepositAmount] = useState('500')

  const detailQuery = useAccountTransactionDashboardQuery(detailAccountNumber)
  const paymentOrderMutation = useCreatePaymentOrderMutation()

  const handleLookup = async (event: React.FormEvent) => {
    event.preventDefault()
    const num = lookupNumber.trim()
    if (!num) return
    setLookingUp(true)
    try {
      const account = await accountApi.getAccountByNumber(num)
      addKnownAccountNumber(userKey, account.accountNumber)
      setLookupNumber('')
      toast.success(`Loaded account ${account.accountNumber}`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Could not load account.')
    } finally {
      setLookingUp(false)
    }
  }

  const handleCreateDepositOrder = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!depositAccountNumber) return
    const numericAmount = Number(depositAmount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Enter a positive deposit amount.')
      return
    }

    try {
      const order = await paymentOrderMutation.mutateAsync({
        accountNumber: depositAccountNumber,
        amount: numericAmount,
        description: 'Account funding via Razorpay order',
      })
      toast.success(
        `Payment order created (${order.razorPayOrderId}) for ${order.currency} ${order.amount}`,
      )
      setDepositAccountNumber(null)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Payment order creation failed.')
    }
  }

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <PageHeader
          title="My Accounts"
          description="Manage your checking, savings, and fixed deposit accounts."
          actions={<CreateAccountDialog />}
        />

        <ApiBoundaryBanner
          error={{
            message:
              'AccountController exposes GET /api/v1/accounts/{accountNumber} and POST /api/v1/accounts/create, without a GET /api/v1/accounts list endpoint. Newly created or looked-up accounts are tracked in your workspace.',
            status: 501,
            isEndpointMissing: true,
          }}
          endpointLabel="GET /api/v1/accounts"
          expectedContract="ApiResponse<AccountResponse[]>"
        />

        <Card>
          <CardContent className="p-4">
            <form
              onSubmit={handleLookup}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={lookupNumber}
                  onChange={(e) => setLookupNumber(e.target.value)}
                  placeholder="Link an existing 12-digit account number..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="outline" disabled={lookingUp}>
                {lookingUp && <Loader2 className="h-4 w-4 animate-spin" />}
                Fetch Account
              </Button>
            </form>
          </CardContent>
        </Card>

        {accounts.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No accounts loaded yet"
            description="Open a new account or fetch an existing account by its 12-digit account number."
            action={<CreateAccountDialog />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {accounts.map((account) => (
              <Card key={account.accountNumber} className="overflow-hidden">
                <div className="h-1 w-full bg-[var(--customer-accent)]" />
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="customer">{account.accountType}</Badge>
                      <AccountStatusBadge status={account.accountStatus} />
                    </div>
                    <CardTitle className="mt-3 text-2xl tabular-nums">
                      {formatCurrency(Number(account.balance))}
                    </CardTitle>
                    <CardDescription className="mt-1 font-mono text-xs">
                      Account #{account.accountNumber}
                    </CardDescription>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]">
                    <CreditCard className="h-5 w-5" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 border-t border-[var(--border-default)] pt-4 text-xs">
                  <div className="grid grid-cols-2 gap-2 text-[var(--text-secondary)]">
                    <div>
                      <span className="text-[var(--text-muted)]">Holder</span>
                      <p className="font-medium text-[var(--text-primary)]">
                        {account.accountHolderName}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Created</span>
                      <p className="font-medium text-[var(--text-primary)]">
                        {formatDateTime(account.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setDetailAccountNumber(account.accountNumber)
                      }
                    >
                      View Details
                    </Button>
                    <Button
                      size="sm"
                      variant="customer"
                      onClick={() =>
                        setDepositAccountNumber(account.accountNumber)
                      }
                    >
                      Fund via Payment Order
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Account Detail Dialog */}
        <Dialog
          open={Boolean(detailAccountNumber)}
          onOpenChange={(open) => !open && setDetailAccountNumber(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Account Details</DialogTitle>
              <DialogDescription>
                Live account metadata &amp; recent transaction summary.
              </DialogDescription>
            </DialogHeader>
            {detailQuery.isLoading ? (
              <div className="py-8 text-center text-sm text-[var(--text-muted)]">
                Loading account details...
              </div>
            ) : detailQuery.data ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3.5 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)]">
                      Account Number
                    </span>
                    <p className="font-mono font-semibold">
                      {detailQuery.data.account.accountNumber}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Balance</span>
                    <p className="font-semibold tabular-nums">
                      {formatCurrency(Number(detailQuery.data.account.balance))}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Email</span>
                    <p className="truncate font-medium">
                      {detailQuery.data.account.email}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">
                      Daily Limit
                    </span>
                    <p className="font-medium tabular-nums">
                      {formatCurrency(
                        Number(detailQuery.data.account.dailyTransactionLimit),
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Recent ledger entries returned:{' '}
                  <strong>{detailQuery.data.transactions.length}</strong>
                </p>
              </div>
            ) : (
              <p className="py-4 text-xs text-[var(--status-critical)]">
                Unable to load account details.
              </p>
            )}
          </DialogContent>
        </Dialog>

        {/* Payment Order Dialog */}
        <Dialog
          open={Boolean(depositAccountNumber)}
          onOpenChange={(open) => !open && setDepositAccountNumber(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Razorpay Deposit Order</DialogTitle>
              <DialogDescription>
                Initiates a payment order via Payment Service (
                <code>POST /api/v1/payments/create-order</code>) for account{' '}
                <span className="font-mono">{depositAccountNumber}</span>.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={handleCreateDepositOrder}
              className="mt-4 space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="deposit-amount">Amount</Label>
                <Input
                  id="deposit-amount"
                  type="number"
                  step="0.01"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDepositAccountNumber(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="customer"
                  disabled={paymentOrderMutation.isPending}
                >
                  {paymentOrderMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Create Order
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </CustomerLayout>
  )
}
