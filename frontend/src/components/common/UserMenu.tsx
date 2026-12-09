import { ChevronDown, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import {
  Avatar,
  AvatarFallback,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/store'
import type { PortalType } from '@/types'

interface UserMenuProps {
  portal: PortalType
}

export function UserMenu({ portal }: UserMenuProps) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const clearSession = useAuthStore((state) => state.clearSession)

  const displayName = user?.fullName ?? (portal === 'admin' ? 'Administrator' : 'Customer')
  const displayEmail = user?.email ?? 'Not signed in'
  const initials = user?.initials ?? (portal === 'admin' ? 'AD' : 'CU')
  const roleLabel = user?.role ?? (portal === 'admin' ? 'ADMIN' : 'USER')

  const handleSignOut = async () => {
    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken })
      }
    } catch {
      // Clear local session even if backend token already expired or was revoked
    } finally {
      clearSession()
      toast.info('Signed out successfully.')
      navigate(ROUTES.LOGIN, { replace: true })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] py-1 pl-1.5 pr-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]/30 cursor-pointer"
          aria-label="Open profile menu"
        >
          <Avatar className="h-7 w-7">
            <AvatarFallback
              className={
                portal === 'customer'
                  ? 'bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]'
                  : 'bg-[var(--admin-accent)]/10 text-[var(--admin-accent)]'
              }
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-xs font-semibold leading-tight text-[var(--text-primary)]">
              {displayName}
            </p>
            <p className="truncate text-[11px] leading-tight text-[var(--text-muted)]">
              {roleLabel}
            </p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {displayName}
              </p>
              <Badge variant={portal === 'customer' ? 'customer' : 'default'}>
                {roleLabel}
              </Badge>
            </div>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {displayEmail}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={() =>
            navigate(
              portal === 'customer'
                ? ROUTES.USER_PROFILE
                : ROUTES.ADMIN_SETTINGS,
            )
          }
        >
          <UserIcon className="h-4 w-4 text-[var(--text-muted)]" />
          <span>{portal === 'customer' ? 'Profile' : 'Console Settings'}</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={() =>
            navigate(
              portal === 'customer'
                ? ROUTES.USER_SECURITY
                : ROUTES.ADMIN_AUDIT_LOGS,
            )
          }
        >
          <ShieldCheck className="h-4 w-4 text-[var(--text-muted)]" />
          <span>{portal === 'customer' ? 'Security' : 'Audit Logs'}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={() => void handleSignOut()}
          className="text-[var(--status-critical)] focus:bg-[var(--status-critical-bg)] focus:text-[var(--status-critical)]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
