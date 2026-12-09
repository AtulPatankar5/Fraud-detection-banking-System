import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import {
  AccountStatusBadge,
  PageHeader,
  RiskLevelBadge,
  TransactionStatusBadge,
} from '@/components/common'
import { ApiBoundaryBanner, ConfirmDialog } from '@/components/feedback'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useAccountDetailQuery,
  useBlockAccountMutation,
  useReviewFraudAlertMutation,
  useTransactionStatusQuery,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import type { ApiClientError } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

export function AdminFraudDetailPage() {
  useDocumentTitle('Fraud Alert Details')
  const { alertId = '' } = useParams<{ alertId: string }>()

  const txQuery = useTransactionStatusQuery(alertId || null, false)
  const senderAccountQuery = useAccountDetailQuery(
    txQuery.data?.senderAccountNumber ?? null,
  )
  const blockMutation = useBlockAccountMutation()
  const reviewMutation = useReviewFraudAlertMutation()

  const [confirmBlockOpen, setConfirmBlockOpen] = useState(false)
  const [confirmDecision, setConfirmDecision] = useState<
    'REVIEWED' | 'APPROVED' | 'REJECTED' | null
  >(null)

  const tx = txQuery.data
  const riskLevel =
    tx?.status === 'FLAGGED'
      ? 'CRITICAL'
      : tx?.status === 'PENDING_VERIFICATION'
        ? 'HIGH'
        : tx?.status === 'FAILED'
          ? 'MEDIUM'
          : 'LOW'

  const handleBlockAccount = async () => {
    if (!tx?.senderAccountNumber) return
    try {
      await blockMutation.mutateAsync(tx.senderAccountNumber)
      toast.success(`Account ${tx.senderAccountNumber} blocked.`)
      setConfirmBlockOpen(false)
      void senderAccountQuery.refetch()
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Unable to block account.')
    }
  }

  const handleReviewDecision = async () => {
    if (!confirmDecision) return
    try {
      await reviewMutation.mutateAsync({
        alertId,
        decision: confirmDecision,
      })
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message)
    } finally {
      setConfirmDecision(null)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title={`Alert Investigation: ${alertId.slice(0, 12)}…`}
          description="Detailed transaction telemetry, sender risk state, and enforcement controls."
          badge={<RiskLevelBadge level={riskLevel} />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.ADMIN_FRAUD}>
                  <ArrowLeft className="h-4 w-4" />
                  Back to Fraud Queue
                </Link>
              </Button>
              {tx && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmBlockOpen(true)}
                >
                  <Ban className="h-4 w-4" />
                  Block Sender Account
                </Button>
              )}
            </div>
          }
        />

        {txQuery.error && (
          <ApiBoundaryBanner
            error={txQuery.error as ApiClientError}
            endpointLabel={`GET /api/v1/transactions/${alertId}`}
            onRetry={() => void txQuery.refetch()}
          />
        )}

        {tx && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Transaction &amp; Risk Breakdown</CardTitle>
                  <TransactionStatusBadge status={tx.status} />
                </div>
                <CardDescription className="font-mono text-xs">
                  ID: {tx.id}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-[var(--border-default)] p-3.5">
                    <span className="text-xs text-[var(--text-muted)]">
                      Amount
                    </span>
                    <p className="mt-1 text-xl font-semibold tabular-nums">
                      {formatCurrency(Number(tx.amount))}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-default)] p-3.5">
                    <span className="text-xs text-[var(--text-muted)]">
                      Sender Account
                    </span>
                    <p className="mt-1 font-mono text-sm font-semibold">
                      {tx.senderAccountNumber}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-default)] p-3.5">
                    <span className="text-xs text-[var(--text-muted)]">
                      Receiver Account
                    </span>
                    <p className="mt-1 font-mono text-sm font-semibold">
                      {tx.receiverAccountNumber}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-4 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Detection / Failure Reason
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    {tx.failureReason ||
                      (tx.status === 'PENDING_VERIFICATION'
                        ? 'Triggered Fraud Detection velocity / spike / balance-drain check.'
                        : 'No failure reason recorded.')}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Event Timeline
                  </p>
                  <div className="space-y-2 border-l-2 border-[var(--border-default)] pl-4 text-xs">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-[var(--admin-accent)]" />
                      <span>
                        Initiated at {formatDateTime(tx.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-warning)]" />
                      <span>Current Status: {tx.status}</span>
                    </div>
                    {tx.completedAt && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        <span>
                          Finalized at {formatDateTime(tx.completedAt)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sender Profile</CardTitle>
                  <CardDescription>
                    Live lookup from Account Service.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {senderAccountQuery.data ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Holder</span>
                        <span className="font-medium">
                          {senderAccountQuery.data.accountHolderName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Status</span>
                        <AccountStatusBadge
                          status={senderAccountQuery.data.accountStatus}
                        />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">
                          Balance
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(
                            Number(senderAccountQuery.data.balance),
                          )}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[var(--text-muted)]">
                      Sender account details unavailable (ownership-scoped on
                      GET /accounts/&#123;acc&#125;).
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldAlert className="h-4 w-4 text-[var(--admin-accent)]" />
                    Case Decisions
                  </CardTitle>
                  <CardDescription>
                    Review workflow actions (requires confirmation).
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDecision('REVIEWED')}
                  >
                    Mark Reviewed
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDecision('APPROVED')}
                  >
                    Approve Transaction
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmDecision('REJECTED')}
                  >
                    Reject Alert
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={confirmBlockOpen}
          onOpenChange={setConfirmBlockOpen}
          destructive
          loading={blockMutation.isPending}
          title="Confirm Account Freeze"
          description={`Block sender account ${tx?.senderAccountNumber ?? ''}? This calls PUT /api/v1/accounts/${tx?.senderAccountNumber ?? ''}/block.`}
          confirmLabel="Block Account"
          onConfirm={handleBlockAccount}
        />

        <ConfirmDialog
          open={Boolean(confirmDecision)}
          onOpenChange={(open) => !open && setConfirmDecision(null)}
          destructive={confirmDecision === 'REJECTED'}
          loading={reviewMutation.isPending}
          title={`Confirm Decision: ${confirmDecision ?? ''}`}
          description="Submit case decision to the Fraud Detection API."
          confirmLabel="Confirm"
          onConfirm={handleReviewDecision}
        />
      </div>
    </AdminLayout>
  )
}
