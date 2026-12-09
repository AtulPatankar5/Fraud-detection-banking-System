import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--admin-accent)]/10 text-[var(--admin-accent)]',
        customer:
          'border-[var(--customer-accent)]/20 bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]',
        critical:
          'border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] text-[var(--status-critical)]',
        success:
          'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]',
        warning:
          'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
        info:
          'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info)]',
        neutral:
          'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

export interface BadgeProps
  extends ComponentProps<'span'>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}
