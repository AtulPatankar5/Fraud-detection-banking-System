import { Mail, ShieldCheck, User, Wallet } from 'lucide-react'

import { PageHeader, StatusBadge } from '@/components/common'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { useAccountSummaryQuery } from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { useAuthStore } from '@/store'
import { formatCurrency } from '@/utils'

export function CustomerProfilePage() {
  useDocumentTitle('Profile')
  const user = useAuthStore((state) => state.user)
  const summaryQuery = useAccountSummaryQuery(false)

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Profile"
          description="Identity details sourced from your authenticated JWT session."
          badge={<StatusBadge variant="success" label="Authenticated" />}
        />

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--customer-accent-subtle)] text-lg font-semibold text-[var(--customer-accent)]">
                {user?.initials ?? 'U'}
              </div>
              <div>
                <CardTitle className="text-lg">
                  {user?.fullName ?? 'Unknown User'}
                </CardTitle>
                <CardDescription className="mt-0.5 flex items-center gap-2">
                  <span>{user?.email}</span>
                  <Badge variant="customer">{user?.role}</Badge>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 border-t border-[var(--border-default)] pt-5 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-default)] p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <User className="h-3.5 w-3.5" />
                User ID
              </span>
              <p className="mt-1 font-mono text-sm font-semibold">
                {user?.userId ?? '—'}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-default)] p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Mail className="h-3.5 w-3.5" />
                Registered Email
              </span>
              <p className="mt-1 truncate text-sm font-semibold">
                {user?.email ?? '—'}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-default)] p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Access Role
              </span>
              <p className="mt-1 text-sm font-semibold">{user?.role ?? '—'}</p>
            </div>

            <div className="rounded-lg border border-[var(--border-default)] p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Wallet className="h-3.5 w-3.5" />
                Accounts &amp; Aggregate Balance
              </span>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {summaryQuery.data
                  ? `${summaryQuery.data.totalAccounts} accounts · ${formatCurrency(Number(summaryQuery.data.totalBalance ?? 0))}`
                  : 'Loading...'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </CustomerLayout>
  )
}
