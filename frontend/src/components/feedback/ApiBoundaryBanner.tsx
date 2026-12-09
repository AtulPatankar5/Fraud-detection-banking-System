import { AlertCircle, PlugZap, RotateCcw } from 'lucide-react'

import { Badge, Button } from '@/components/ui'
import type { ApiClientError } from '@/types'

interface ApiBoundaryBannerProps {
  error: ApiClientError | null | undefined
  endpointLabel?: string
  expectedContract?: string
  onRetry?: () => void
}

/**
 * Surfaces real API errors or clearly documents missing backend endpoints
 * without fabricating success responses or mock data.
 */
export function ApiBoundaryBanner({
  error,
  endpointLabel,
  expectedContract,
  onRetry,
}: ApiBoundaryBannerProps) {
  if (!error) return null

  const isMissing = Boolean(error.isEndpointMissing || error.status === 501)

  return (
    <div
      role="alert"
      className={
        isMissing
          ? 'rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 text-sm'
          : 'rounded-xl border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] p-4 text-sm'
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={
              isMissing
                ? 'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-[var(--status-warning)]'
                : 'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-[var(--status-critical)]'
            }
          >
            {isMissing ? (
              <PlugZap className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {isMissing
                  ? 'Backend API Integration Pending'
                  : 'API Request Failed'}
              </p>
              {endpointLabel && (
                <Badge variant={isMissing ? 'warning' : 'critical'}>
                  {endpointLabel}
                </Badge>
              )}
              {error.status && !isMissing && (
                <Badge variant="neutral">HTTP {error.status}</Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {error.message}
            </p>
            {expectedContract && (
              <p className="text-[11px] font-mono text-[var(--text-muted)]">
                Expected contract: {expectedContract}
              </p>
            )}
          </div>
        </div>
        {onRetry && !isMissing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </div>
    </div>
  )
}
