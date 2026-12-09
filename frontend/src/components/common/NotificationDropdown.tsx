import { useState } from 'react'
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info } from 'lucide-react'

import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import type { NotificationItem } from '@/types'

const INITIAL_PLACEHOLDER_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Critical Fraud Alert UI Slot',
    description: 'High-risk velocity rule alerts will appear here once connected.',
    timestamp: 'Placeholder',
    severity: 'critical',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'Settlement Stream Ready',
    description: 'Real-time transaction settlement events await Phase 2 integration.',
    timestamp: 'Placeholder',
    severity: 'success',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'System Telemetry Shell',
    description: 'Gateway & service health alerts will populate from live telemetry.',
    timestamp: 'Placeholder',
    severity: 'info',
    read: true,
  },
]

export function NotificationDropdown() {
  const [items, setItems] = useState<NotificationItem[]>(
    INITIAL_PLACEHOLDER_NOTIFICATIONS,
  )

  const unreadCount = items.filter((item) => !item.read).length
  const hasCriticalUnread = items.some(
    (item) => !item.read && item.severity === 'critical',
  )

  const markAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, read: true })))
  }

  const toggleItemRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative h-9 w-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              className={cn(
                'absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white',
                hasCriticalUnread
                  ? 'bg-[var(--status-critical)]'
                  : 'bg-[var(--admin-accent)]',
              )}
            >
              {unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <DropdownMenuLabel className="p-0 text-sm font-semibold text-[var(--text-primary)]">
              Notifications
            </DropdownMenuLabel>
            <Badge variant="neutral" className="text-[10px]">
              Shell Preview
            </Badge>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--admin-accent)] hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />
        <div className="max-h-80 divide-y divide-[var(--border-default)] overflow-y-auto">
          {items.map((item) => {
            const Icon =
              item.severity === 'critical'
                ? AlertTriangle
                : item.severity === 'success'
                  ? CheckCircle2
                  : Info

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItemRead(item.id)}
                className={cn(
                  'flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer',
                  !item.read && 'bg-[var(--bg-subtle)]/40',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                    item.severity === 'critical' &&
                      'bg-[var(--status-critical-bg)] text-[var(--status-critical)]',
                    item.severity === 'success' &&
                      'bg-[var(--status-success-bg)] text-[var(--status-success)]',
                    item.severity === 'info' &&
                      'bg-[var(--status-info-bg)] text-[var(--status-info)]',
                    item.severity === 'warning' &&
                      'bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </p>
                    {!item.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--admin-accent)]" />
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    {item.description}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {item.timestamp}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
