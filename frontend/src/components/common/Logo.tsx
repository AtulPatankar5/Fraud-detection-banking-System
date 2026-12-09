import { cn } from '@/lib/utils'
import type { PortalType } from '@/types'

interface LogoProps {
  tone?: 'light' | 'dark'
  portal?: PortalType
  collapsed?: boolean
  subtitle?: string
  className?: string
}

export function Logo({
  tone = 'light',
  portal = 'admin',
  collapsed = false,
  subtitle,
  className,
}: LogoProps) {
  const accentColor = portal === 'customer' ? '#059669' : '#3B82F6'

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-xs transition-colors',
          tone === 'dark'
            ? 'border-white/10 bg-white/5'
            : 'border-[var(--border-default)] bg-[var(--bg-surface)]',
        )}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L20 6.2V12.2C20 16.9 16.6 20.4 12 21.8C7.4 20.4 4 16.9 4 12.2V6.2L12 2.5Z"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 12.25L11 14.5L15.5 9.75"
            stroke={tone === 'dark' ? '#F8FAFC' : '#0F172A'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col overflow-hidden">
          <span
            className={cn(
              'truncate text-sm font-semibold tracking-tight leading-tight',
              tone === 'dark' ? 'text-white' : 'text-[var(--text-primary)]',
            )}
          >
            Aegis Ledger
          </span>
          {subtitle && (
            <span
              className={cn(
                'truncate text-[11px] font-medium leading-tight',
                tone === 'dark'
                  ? 'text-[var(--admin-sidebar-text-muted)]'
                  : 'text-[var(--text-muted)]',
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
