import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'

import { ROUTES } from '@/app/config/constants'
import { PageHeader, TransactionStatusBadge } from '@/components/common'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Separator,
} from '@/components/ui'
import { OtpVerificationCard } from '@/features/customer/components/OtpVerificationCard'
import { useDocumentTitle } from '@/hooks'
import {
  useInitiateTransferMutation,
  useKnownAccountsQueries,
  useTransactionStatusQuery,
} from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { useAuthStore } from '@/store'
import type {
  AccountResponse,
  ApiClientError,
  TransactionResponse,
} from '@/types'
import { formatCurrency, formatDateTime, maskAccountNumber } from '@/utils'

const transferSchema = z
  .object({
    senderAccountNumber: z
      .string()
      .trim()
      .min(6, 'Select or enter your sender account number.'),
    receiverAccountNumber: z
      .string()
      .trim()
      .min(6, 'Receiver account number is required.'),
    amount: z
      .number({ message: 'Enter a valid numeric amount.' })
      .positive('Transfer amount must be positive.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid notification email.')
      .optional()
      .or(z.literal('')),
    description: z.string().trim().max(200).optional(),
  })
  .refine(
    (data) => data.senderAccountNumber !== data.receiverAccountNumber,
    {
      message: 'Sender and receiver accounts must be different.',
      path: ['receiverAccountNumber'],
    },
  )

type TransferFormValues = z.infer<typeof transferSchema>

type TransferStep = 1 | 2 | 3 | 4

export function CustomerTransferPage() {
  useDocumentTitle('Transfer Money')
  const user = useAuthStore((state) => state.user)
  const knownQueries = useKnownAccountsQueries()
  const accounts = useMemo(
    () =>
      knownQueries
        .map((q) => q.data)
        .filter((item): item is AccountResponse => Boolean(item)),
    [knownQueries],
  )

  const [step, setStep] = useState<TransferStep>(1)
  const [submittedDraft, setSubmittedDraft] =
    useState<TransferFormValues | null>(null)
  const [transactionResult, setTransactionResult] =
    useState<TransactionResponse | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const transferMutation = useInitiateTransferMutation()

  // Poll transaction status while PENDING or PROCESSING
  const polledTxQuery = useTransactionStatusQuery(
    transactionResult?.id ?? null,
    step === 3 || step === 4,
  )

  const currentTransaction = polledTxQuery.data ?? transactionResult

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      senderAccountNumber: accounts[0]?.accountNumber ?? '',
      receiverAccountNumber: '',
      amount: 100,
      email: user?.email ?? '',
      description: '',
    },
  })

  const handleReviewStep = (values: TransferFormValues) => {
    setSubmittedDraft(values)
    setSubmitError(null)
    setStep(2)
  }

  const handleExecuteTransfer = async () => {
    if (!submittedDraft) return
    setSubmitError(null)
    setStep(3)

    try {
      const response = await transferMutation.mutateAsync({
        senderAccountNumber: submittedDraft.senderAccountNumber,
        receiverAccountNumber: submittedDraft.receiverAccountNumber,
        amount: submittedDraft.amount,
        email: submittedDraft.email || undefined,
        description: submittedDraft.description || undefined,
      })
      setTransactionResult(response)
      setStep(4)
      toast.info(`Transfer submitted (${response.status}).`)
    } catch (err) {
      const apiError = err as ApiClientError
      setSubmitError(apiError.message || 'Transfer request failed.')
      setStep(2)
      toast.error(apiError.message || 'Transfer failed.')
    }
  }

  const handleResetFlow = () => {
    setStep(1)
    setSubmittedDraft(null)
    setTransactionResult(null)
    setSubmitError(null)
    reset()
  }

  const stepsMeta = [
    { num: 1, label: 'Details' },
    { num: 2, label: 'Review' },
    { num: 3, label: 'Submit' },
    { num: 4, label: 'Status / OTP' },
  ] as const

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title="Transfer Money"
          description="SAGA-orchestrated transfer with real-time fraud scoring and step-up OTP verification."
        />

        {/* Stepper Header */}
        <nav aria-label="Transfer steps" className="grid grid-cols-4 gap-2">
          {stepsMeta.map((item) => {
            const active = step === item.num
            const completed = step > item.num
            return (
              <div
                key={item.num}
                className={`rounded-lg border px-3 py-2 text-center text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--customer-accent)] bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]'
                    : completed
                      ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                <span className="font-semibold">{item.num}.</span> {item.label}
              </div>
            )
          })}
        </nav>

        {/* STEP 1: Transfer Details */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Transfer Details</CardTitle>
              <CardDescription>
                Choose your source account and destination account number.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit(handleReviewStep)}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="tx-sender">Sender Account Number</Label>
                  {accounts.length > 0 ? (
                    <Select
                      id="tx-sender"
                      hasError={Boolean(errors.senderAccountNumber)}
                      {...register('senderAccountNumber')}
                    >
                      {accounts.map((acc) => (
                        <option
                          key={acc.accountNumber}
                          value={acc.accountNumber}
                        >
                          {acc.accountType} ({maskAccountNumber(acc.accountNumber)}) —{' '}
                          {formatCurrency(Number(acc.balance))}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      id="tx-sender"
                      placeholder="Enter your 12-digit sender account number"
                      hasError={Boolean(errors.senderAccountNumber)}
                      {...register('senderAccountNumber')}
                    />
                  )}
                  {errors.senderAccountNumber && (
                    <p className="text-xs text-[var(--status-critical)]">
                      {errors.senderAccountNumber.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-receiver">Receiver Account Number</Label>
                  <Input
                    id="tx-receiver"
                    placeholder="12-digit destination account number"
                    hasError={Boolean(errors.receiverAccountNumber)}
                    {...register('receiverAccountNumber')}
                  />
                  {errors.receiverAccountNumber && (
                    <p className="text-xs text-[var(--status-critical)]">
                      {errors.receiverAccountNumber.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="tx-amount">Amount</Label>
                    <Input
                      id="tx-amount"
                      type="number"
                      step="0.01"
                      hasError={Boolean(errors.amount)}
                      {...register('amount', { valueAsNumber: true })}
                    />
                    {errors.amount && (
                      <p className="text-xs text-[var(--status-critical)]">
                        {errors.amount.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="tx-email">Alert Email (Optional)</Label>
                    <Input
                      id="tx-email"
                      type="email"
                      placeholder="alerts@example.com"
                      hasError={Boolean(errors.email)}
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-[var(--status-critical)]">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-description">Description</Label>
                  <Input
                    id="tx-description"
                    placeholder="Invoice #204, vendor payout, or transfer memo"
                    {...register('description')}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="customer">
                    Review Transfer
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: Review Transfer */}
        {step === 2 && submittedDraft && (
          <Card>
            <CardHeader>
              <CardTitle>Review &amp; Confirm Transfer</CardTitle>
              <CardDescription>
                Verify all account numbers and amounts before submitting to the
                SAGA coordinator.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] p-3.5 text-xs text-[var(--status-critical)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">From Account</span>
                  <span className="font-mono font-semibold">
                    {submittedDraft.senderAccountNumber}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">To Account</span>
                  <span className="font-mono font-semibold">
                    {submittedDraft.receiverAccountNumber}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Amount</span>
                  <span className="text-lg font-semibold text-[var(--customer-accent)] tabular-nums">
                    {formatCurrency(submittedDraft.amount)}
                  </span>
                </div>
                {submittedDraft.description && (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[var(--text-muted)]">
                        Description
                      </span>
                      <span className="text-right font-medium">
                        {submittedDraft.description}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Edit Details
                </Button>
                <Button
                  type="button"
                  variant="customer"
                  onClick={() => void handleExecuteTransfer()}
                >
                  <Send className="h-4 w-4" />
                  Confirm &amp; Submit
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: Submitting */}
        {step === 3 && (
          <Card>
            <CardContent className="flex flex-col items-center p-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-[var(--customer-accent)]" />
              <h3 className="mt-4 text-base font-semibold">
                Submitting transfer to Gateway...
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Reserving sender balance and initiating asynchronous fraud check.
              </p>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: Backend Status & OTP Handling */}
        {step === 4 && currentTransaction && (
          <div className="space-y-4">
            {currentTransaction.status === 'PENDING_VERIFICATION' ? (
              <OtpVerificationCard
                transaction={currentTransaction}
                onUpdated={(updated) => setTransactionResult(updated)}
              />
            ) : (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      {currentTransaction.status === 'COMPLETED' ? (
                        <CheckCircle2 className="h-5 w-5 text-[var(--status-success)]" />
                      ) : currentTransaction.status === 'PROCESSING' ||
                        currentTransaction.status === 'PENDING' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-[var(--admin-accent)]" />
                      ) : (
                        <ShieldAlert className="h-5 w-5 text-[var(--status-critical)]" />
                      )}
                      Transfer Status
                    </CardTitle>
                    <TransactionStatusBadge status={currentTransaction.status} />
                  </div>
                  <CardDescription>
                    Transaction ID:{' '}
                    <span className="font-mono">{currentTransaction.id}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {(currentTransaction.status === 'PROCESSING' ||
                    currentTransaction.status === 'PENDING') && (
                    <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-3.5 py-2.5 text-xs text-[var(--status-info)]">
                      Transfer accepted and currently undergoing fraud evaluation.
                      Checking status automatically every 3 seconds...
                    </div>
                  )}

                  {currentTransaction.failureReason && (
                    <div className="rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3.5 py-2.5 text-xs text-[var(--status-critical)]">
                      Reason: {currentTransaction.failureReason}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3.5 text-xs">
                    <div>
                      <span className="text-[var(--text-muted)]">Amount</span>
                      <p className="font-semibold tabular-nums">
                        {formatCurrency(Number(currentTransaction.amount))}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Reference</span>
                      <p className="font-mono font-medium">
                        {currentTransaction.referenceNumber ?? '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Created</span>
                      <p className="font-medium">
                        {formatDateTime(currentTransaction.createdAt)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">
                        Completed
                      </span>
                      <p className="font-medium">
                        {formatDateTime(currentTransaction.completedAt)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={handleResetFlow}>
                Start Another Transfer
              </Button>
              <Button variant="customer" asChild>
                <Link to={ROUTES.USER_TRANSACTIONS}>
                  View Transaction History
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  )
}
