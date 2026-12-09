import { StatusBadge } from './StatusBadge'
import type {
  AccountStatus,
  RiskLevel,
  StatusVariant,
  TransactionStatus,
} from '@/types'

const TX_STATUS_MAP: Record<
  TransactionStatus,
  { variant: StatusVariant; label: string }
> = {
  PENDING: { variant: 'neutral', label: 'Pending' },
  PROCESSING: { variant: 'info', label: 'Processing' },
  PENDING_VERIFICATION: { variant: 'warning', label: 'OTP Required' },
  COMPLETED: { variant: 'success', label: 'Completed' },
  FAILED: { variant: 'critical', label: 'Failed' },
  FLAGGED: { variant: 'critical', label: 'Flagged' },
}

const ACCOUNT_STATUS_MAP: Record<
  AccountStatus,
  { variant: StatusVariant; label: string }
> = {
  ACTIVE: { variant: 'success', label: 'Active' },
  BLOCKED: { variant: 'critical', label: 'Blocked' },
  CLOSED: { variant: 'neutral', label: 'Closed' },
}

const RISK_LEVEL_MAP: Record<
  RiskLevel,
  { variant: StatusVariant; label: string }
> = {
  CRITICAL: { variant: 'critical', label: 'Critical' },
  HIGH: { variant: 'critical', label: 'High Risk' },
  MEDIUM: { variant: 'warning', label: 'Medium Risk' },
  LOW: { variant: 'success', label: 'Low Risk' },
}

export function TransactionStatusBadge({
  status,
}: {
  status: TransactionStatus | string
}) {
  const mapped = TX_STATUS_MAP[status as TransactionStatus] ?? {
    variant: 'neutral' as StatusVariant,
    label: status,
  }
  return <StatusBadge variant={mapped.variant} label={mapped.label} />
}

export function AccountStatusBadge({
  status,
}: {
  status: AccountStatus | string
}) {
  const mapped = ACCOUNT_STATUS_MAP[status as AccountStatus] ?? {
    variant: 'neutral' as StatusVariant,
    label: status,
  }
  return <StatusBadge variant={mapped.variant} label={mapped.label} />
}

export function RiskLevelBadge({ level }: { level: RiskLevel }) {
  const mapped = RISK_LEVEL_MAP[level]
  return <StatusBadge variant={mapped.variant} label={mapped.label} />
}
