import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Loader2, Plus, RotateCw } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useCreatePaymentOrderMutation,
  useListPaymentsQuery,
  useReprocessPaymentFailedMutation,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import type { ApiClientError, PaymentRecord } from '@/types'
import { formatCurrency } from '@/utils'

export function AdminPaymentsPage() {
  useDocumentTitle('Payment Management')
  const paymentsQuery = useListPaymentsQuery()
  const createOrderMutation = useCreatePaymentOrderMutation()
  const reprocessMutation = useReprocessPaymentFailedMutation()

  const [createdOrders, setCreatedOrders] = useState<PaymentRecord[]>([])
  const [accountNumber, setAccountNumber] = useState('')
  const [amount, setAmount] = useState('500')

  const [reprocessEventId, setReprocessEventId] = useState('')
  const [reprocessPaymentId, setReprocessPaymentId] = useState('')
  const [reprocessAccount, setReprocessAccount] = useState('')
  const [reprocessAmount, setReprocessAmount] = useState('100')

  const handleCreateOrder = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!accountNumber.trim()) return
    try {
      const res = await createOrderMutation.mutateAsync({
        accountNumber: accountNumber.trim(),
        amount: Number(amount),
        description: 'Admin test payment order',
      })
      setCreatedOrders((prev) => [
        {
          id: res.paymentId,
          paymentId: res.paymentId,
          accountNumber: accountNumber.trim(),
          provider: 'RAZORPAY',
          amount: Number(res.amount),
          currency: res.currency,
          status: 'CREATED',
          reference: res.razorPayOrderId,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
      toast.success(`Razorpay order ${res.razorPayOrderId} created.`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Failed to create payment order.')
    }
  }

  const handleReprocess = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const msg = await reprocessMutation.mutateAsync({
        eventId: reprocessEventId.trim(),
        paymentId: reprocessPaymentId.trim(),
        accountNumber: reprocessAccount.trim(),
        amount: Number(reprocessAmount),
      })
      toast.success(msg || 'Payment failure event re-queued.')
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Unable to reprocess payment event.')
    }
  }

  const columns: ColumnDef<PaymentRecord, unknown>[] = useMemo(
    () => [
      {
        accessorKey: 'paymentId',
        header: 'Payment ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.paymentId}</span>
        ),
      },
      {
        accessorKey: 'reference',
        header: 'Provider Ref',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.reference}</span>
        ),
      },
      { accessorKey: 'provider', header: 'Provider' },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(row.original.amount, row.original.currency)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge variant="info" label={row.original.status} />
        ),
      },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Payment Management"
          description="Razorpay payment orders, settlement status, and failed-payment DLT recovery."
        />

        {paymentsQuery.error && (
          <ApiBoundaryBanner
            error={paymentsQuery.error}
            endpointLabel="GET /api/v1/payments"
            expectedContract="ApiResponse<PaymentRecord[]>"
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Create Razorpay Order (POST /api/v1/payments/create-order)
              </CardTitle>
              <CardDescription>
                Initiates a Razorpay order on Payment Service.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateOrder} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="pay-acc">Account Number</Label>
                    <Input
                      id="pay-acc"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="12-digit account"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pay-amt">Amount</Label>
                    <Input
                      id="pay-amt"
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={createOrderMutation.isPending}
                >
                  {createOrderMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Order
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Reprocess Failed Payment Event
              </CardTitle>
              <CardDescription>
                Requires Gateway route for{' '}
                <code>POST /api/v1/notifications/reprocess/payment-failed</code>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReprocess} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Event ID"
                    value={reprocessEventId}
                    onChange={(e) => setReprocessEventId(e.target.value)}
                  />
                  <Input
                    placeholder="Payment ID"
                    value={reprocessPaymentId}
                    onChange={(e) => setReprocessPaymentId(e.target.value)}
                  />
                  <Input
                    placeholder="Account Number"
                    value={reprocessAccount}
                    onChange={(e) => setReprocessAccount(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={reprocessAmount}
                    onChange={(e) => setReprocessAmount(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={reprocessMutation.isPending}
                >
                  {reprocessMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCw className="h-4 w-4" />
                  )}
                  Reprocess Event
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <DataTable
          columns={columns}
          data={createdOrders}
          emptyTitle="No payment history loaded"
          emptyDescription="Payment history listing awaits GET /api/v1/payments; newly created orders in this session appear here."
        />
      </div>
    </AdminLayout>
  )
}
