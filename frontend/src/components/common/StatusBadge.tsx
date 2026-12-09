import { Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { StatusVariant } from '@/types'

interface StatusBadgeProps {
  variant: StatusVariant
  label: string
  withDot?: boolean
  className?: string
}

const DOT_COLORS: Record<StatusVariant, string> = {
  success: 'bg-[var(--status-success)]',
  critical: 'bg-[var(--status-critical)]',
  warning: 'bg-[var(--status-warning)]',
  info: 'bg-[var(--status-info)]',
  neutral: 'bg-[var(--text-muted)]',
}

export function StatusBadge({
  variant,
  label,
  withDot = true,
  className,
}: StatusBadgeProps) {
  return (
    <Badge variant={variant} className={className}>
      {withDot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', DOT_COLORS[variant])}
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </Badge>
  )
}
