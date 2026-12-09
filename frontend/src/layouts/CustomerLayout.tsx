import type { ReactNode } from 'react'
import { Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { CUSTOMER_NAV_ITEMS } from '@/app/config/navigation'
import { ROUTES } from '@/app/config/constants'
import { Logo, StatusBadge, ThemeToggle, UserMenu } from '@/components/common'
import { Button, Sheet, SheetContent, SheetTitle } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store'
import type { NavItem } from '@/types'

interface CustomerLayoutProps {
  children: ReactNode
}

function CustomerSidebarLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  onNavigate?: () => void
}) {
  const location = useLocation()
  const active = location.pathname === item.to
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
          ? 'bg-[var(--customer-accent-subtle)] text-[var(--customer-accent)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
      )}
    >
      <Icon
        className={cn(
          'h-4 w-4 shrink-0 transition-colors',
          active
            ? 'text-[var(--customer-accent)]'
            : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
        )}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  )
}

function CustomerSidebarContent({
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
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-[var(--border-default)] px-4',
          collapsed ? 'justify-center px-2' : 'justify-between',
        )}
      >
        <Link to={ROUTES.USER_DASHBOARD} onClick={onNavigate}>
          <Logo
            tone="light"
            portal="customer"
            collapsed={collapsed}
            subtitle="Customer Banking"
          />
        </Link>
      </div>

      <nav
        aria-label="Customer banking navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-5"
      >
        {!collapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Banking
          </p>
        )}
        {CUSTOMER_NAV_ITEMS.map((item) => (
          <CustomerSidebarLink
            key={item.id}
            item={item}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="border-t border-[var(--border-default)] p-3">
        {!collapsed && (
          <div className="mb-2.5 rounded-xl border border-[var(--customer-accent)]/20 bg-[var(--customer-accent-subtle)] px-3 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--customer-accent)]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Fraud Shield Active</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Transfers are screened automatically before settlement.
            </p>
          </div>
        )}
        {showCollapseControl && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer',
              collapsed && 'justify-center px-2',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse navigation</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export function CustomerLayout({ children }: CustomerLayoutProps) {
  const collapsed = useUIStore((state) => state.customerSidebarCollapsed)
  const toggleCollapsed = useUIStore(
    (state) => state.toggleCustomerSidebarCollapsed,
  )
  const mobileNavOpen = useUIStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUIStore((state) => state.setMobileNavOpen)

  return (
    <div
      data-portal="customer"
      className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:shrink-0 lg:flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-all duration-200',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
        )}
      >
        <div className="sticky top-0 h-screen">
          <CustomerSidebarContent
            collapsed={collapsed}
            onToggleCollapse={toggleCollapsed}
            showCollapseControl
          />
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Customer Navigation</SheetTitle>
          <CustomerSidebarContent
            collapsed={false}
            onNavigate={() => setMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 border border-[var(--border-default)]"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Digital Banking Portal
              </span>
              <StatusBadge
                variant="success"
                label="Protected"
                className="hidden sm:inline-flex"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            <UserMenu portal="customer" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
