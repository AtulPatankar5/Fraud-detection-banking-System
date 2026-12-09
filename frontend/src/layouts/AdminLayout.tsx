import { useState, type ReactNode } from 'react'
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import {
  ADMIN_GOVERNANCE_NAV,
  ADMIN_OPERATIONS_NAV,
} from '@/app/config/navigation'
import { ROUTES } from '@/app/config/constants'
import {
  Logo,
  NotificationDropdown,
  SearchInput,
  StatusBadge,
  ThemeToggle,
  UserMenu,
} from '@/components/common'
import { Button, Sheet, SheetContent, SheetTitle } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store'
import type { NavItem } from '@/types'

interface AdminLayoutProps {
  children: ReactNode
}

function AdminSidebarLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  onNavigate?: () => void
}) {
  const location = useLocation()
  const active =
    location.pathname === item.to ||
    (item.to !== ROUTES.ADMIN_DASHBOARD &&
      location.pathname.startsWith(`${item.to}/`))
  const Icon = item.icon

  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        collapsed && 'justify-center px-2',
        active
          ? 'bg-[var(--admin-sidebar-active)] text-white'
          : 'text-[var(--admin-sidebar-text)] hover:bg-[var(--admin-sidebar-hover)] hover:text-white',
      )}
    >
      <Icon
        className={cn(
          'h-4 w-4 shrink-0 transition-colors',
          active
            ? 'text-[var(--admin-accent)]'
            : 'text-[var(--admin-sidebar-text-muted)] group-hover:text-white',
        )}
      />
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge && (
            <span className="rounded-full bg-[#DC2626]/20 px-2 py-0.5 text-[10px] font-semibold text-[#FCA5A5]">
              {item.badge}
            </span>
          )}
        </>
      )}
    </Link>
  )
}

function AdminSidebarContent({
  collapsed,
  onNavigate,
  onToggleCollapse,
  showCollapseControl = false,
}: {
  collapsed: boolean
  onNavigate?: () => void
  onToggleCollapse?: () => void
  showCollapseControl?: boolean
}) {
  return (
    <div className="flex h-full flex-col bg-[#101B2D] text-white">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-[#1C2B42] px-4',
          collapsed ? 'justify-center px-2' : 'justify-between',
        )}
      >
        <Link to={ROUTES.ADMIN_DASHBOARD} onClick={onNavigate}>
          <Logo
            tone="dark"
            portal="admin"
            collapsed={collapsed}
            subtitle="Admin Risk Console"
          />
        </Link>
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7C8EA6]">
              Operations
            </p>
          )}
          {ADMIN_OPERATIONS_NAV.map((item) => (
            <AdminSidebarLink
              key={item.id}
              item={item}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7C8EA6]">
              Governance
            </p>
          )}
          {ADMIN_GOVERNANCE_NAV.map((item) => (
            <AdminSidebarLink
              key={item.id}
              item={item}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>

      <div className="border-t border-[#1C2B42] p-3">
        {!collapsed && (
          <div className="mb-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">API Gateway</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Connected
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#7C8EA6]">
              Zero-Trust Edge :8080
            </p>
          </div>
        )}
        {showCollapseControl && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer',
              collapsed && 'justify-center px-2',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()
  const collapsed = useUIStore((state) => state.adminSidebarCollapsed)
  const toggleCollapsed = useUIStore(
    (state) => state.toggleAdminSidebarCollapsed,
  )
  const mobileNavOpen = useUIStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUIStore((state) => state.setMobileNavOpen)

  const handleGlobalSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = searchQuery.trim()
    if (!trimmed) return
    navigate(
      `${ROUTES.ADMIN_TRANSACTIONS}?q=${encodeURIComponent(trimmed)}`,
    )
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:shrink-0 lg:flex-col border-r border-[#1C2B42] transition-all duration-200',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
        )}
      >
        <div className="sticky top-0 h-screen">
          <AdminSidebarContent
            collapsed={collapsed}
            onToggleCollapse={toggleCollapsed}
            showCollapseControl
          />
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          hideCloseButton
          className="w-64 border-r border-[#1C2B42] bg-[#101B2D] p-0"
        >
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <AdminSidebarContent
            collapsed={false}
            onNavigate={() => setMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 border border-[var(--border-default)]"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <form
              onSubmit={handleGlobalSearchSubmit}
              className="w-full max-w-sm sm:max-w-md"
            >
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Lookup transaction ID or account number..."
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <StatusBadge
              variant="info"
              label="Admin Console"
              className="hidden md:inline-flex"
            />
            <ThemeToggle />
            <NotificationDropdown />
            <UserMenu portal="admin" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
