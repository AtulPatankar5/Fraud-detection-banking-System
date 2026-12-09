import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export interface InputProps extends ComponentProps<'input'> {
  hasError?: boolean
}

export function Input({ className, type, hasError, ...props }: InputProps) {
  return (
    <input
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        'flex h-10 w-full rounded-lg border bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] shadow-xs transition-colors placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50',
        hasError
          ? 'border-[var(--status-critical)] focus-visible:ring-[var(--status-critical)]/25'
          : 'border-[var(--border-default)] focus-visible:border-[var(--admin-accent)] focus-visible:ring-[var(--admin-accent)]/20',
        className,
      )}
      {...props}
    />
  )
}
