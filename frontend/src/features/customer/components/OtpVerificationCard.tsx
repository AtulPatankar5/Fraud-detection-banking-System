import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'

import { OTP_CONFIG } from '@/app/config/constants'
import { TransactionStatusBadge } from '@/components/common'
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
import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from '@/hooks/queries'
import type { ApiClientError, TransactionResponse } from '@/types'
import { formatCurrency } from '@/utils'

interface OtpVerificationCardProps {
  transaction: TransactionResponse
  onUpdated: (updated: TransactionResponse) => void
}

export function OtpVerificationCard({
  transaction,
  onUpdated,
}: OtpVerificationCardProps) {
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState<string | null>(null)
  const [attemptsUsed, setAttemptsUsed] = useState(0)
  const [resendsUsed, setResendsUsed] = useState(0)
  const [expirySeconds, setExpirySeconds] = useState<number>(
    OTP_CONFIG.EXPIRY_SECONDS,
  )
  const [resendCooldown, setResendCooldown] = useState(0)

  const verifyMutation = useVerifyOtpMutation()
  const resendMutation = useResendOtpMutation()

  useEffect(() => {
    const timer = window.setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0))
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault()
    setOtpError(null)

    if (!/^\d{6}$/.test(otp.trim())) {
      setOtpError('Enter the 6-digit numeric verification code.')
      return
    }

    try {
      const updated = await verifyMutation.mutateAsync({
        transactionId: transaction.id,
        otp: otp.trim(),
      })
      onUpdated(updated)
      if (updated.status === 'COMPLETED') {
        toast.success('OTP verified. Transfer completed.')
      } else if (updated.status === 'FLAGGED') {
        toast.error(
          'Transaction flagged after failed verification. Amount refunded via SAGA.',
        )
      }
    } catch (err) {
      const apiError = err as ApiClientError
      setAttemptsUsed((prev) => prev + 1)
      const message =
        apiError.details ||
        apiError.message ||
        'Invalid OTP. Please check your email and try again.'
      setOtpError(message)
      toast.error(message)
    }
  }

  const handleResend = async () => {
    setOtpError(null)
    try {
      const updated = await resendMutation.mutateAsync(transaction.id)
      setResendsUsed((prev) => prev + 1)
      setResendCooldown(OTP_CONFIG.RESEND_COOLDOWN_SECONDS)
      setExpirySeconds(OTP_CONFIG.EXPIRY_SECONDS)
      onUpdated(updated)
      toast.success('A new 6-digit OTP has been dispatched.')
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Unable to resend OTP right now.')
    }
  }

  if (transaction.status === 'COMPLETED') {
    return (
      <Card className="border-[var(--status-success-border)]">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            Verification Complete — Transfer Settled
          </h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {formatCurrency(transaction.amount)} transferred from{' '}
            <span className="font-mono">{transaction.senderAccountNumber}</span>{' '}
            to{' '}
            <span className="font-mono">
              {transaction.receiverAccountNumber}
            </span>
            .
          </p>
        </CardContent>
      </Card>
    )
  }

  if (transaction.status === 'FLAGGED' || transaction.status === 'FAILED') {
    return (
      <Card className="border-[var(--status-critical-border)]">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-critical-bg)] text-[var(--status-critical)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <TransactionStatusBadge status={transaction.status} />
          <h3 className="mt-3 text-lg font-semibold text-[var(--text-primary)]">
            Transfer Blocked &amp; Refunded
          </h3>
          <p className="mt-1 max-w-md text-sm text-[var(--text-muted)]">
            {transaction.failureReason ||
              'Verification failed or expired. SAGA compensation has refunded the deducted balance.'}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-[var(--status-warning-border)]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--status-warning)]" />
            <CardTitle>Step-Up 2FA OTP Required</CardTitle>
          </div>
          <TransactionStatusBadge status={transaction.status} />
        </div>
        <CardDescription>
          Our fraud detection engine flagged this{' '}
          <strong className="text-[var(--text-primary)]">
            {formatCurrency(transaction.amount)}
          </strong>{' '}
          transfer for additional verification. Enter the 6-digit OTP sent to
          your registered email.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--status-warning)]" />
            Expires in{' '}
            <strong className="font-mono text-[var(--text-primary)]">
              {formatTimer(expirySeconds)}
            </strong>
          </span>
          <span className="text-[var(--text-muted)]">
            Attempts used: {attemptsUsed} / {OTP_CONFIG.MAX_ATTEMPTS}
          </span>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="otp-code">6-Digit Verification Code</Label>
            <Input
              id="otp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={otp}
              disabled={verifyMutation.isPending || expirySeconds === 0}
              hasError={Boolean(otpError)}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                setOtpError(null)
              }}
              className="text-center font-mono text-lg tracking-[0.4em]"
            />
            {otpError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-critical)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{otpError}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                resendCooldown > 0 ||
                resendsUsed >= OTP_CONFIG.MAX_RESENDS ||
                resendMutation.isPending
              }
              onClick={() => void handleResend()}
            >
              {resendMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : resendsUsed >= OTP_CONFIG.MAX_RESENDS
                  ? 'Max resends reached'
                  : 'Resend OTP'}
            </Button>

            <Button
              type="submit"
              variant="customer"
              disabled={verifyMutation.isPending || expirySeconds === 0}
            >
              {verifyMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify & Complete Transfer'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
