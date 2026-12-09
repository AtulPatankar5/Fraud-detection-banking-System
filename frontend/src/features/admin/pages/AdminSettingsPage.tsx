import { Server, Shield, SlidersHorizontal } from 'lucide-react'

import { POLLING_INTERVALS } from '@/app/config/constants'
import { PageHeader, StatusBadge, ThemeToggle } from '@/components/common'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { AdminLayout } from '@/layouts'
import { env } from '@/lib/env'

export function AdminSettingsPage() {
  useDocumentTitle('Admin Settings')

  return (
    <AdminLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Console Settings"
          description="API Gateway connectivity, theme preferences, and real-time polling configuration."
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Server className="h-4 w-4 text-[var(--admin-accent)]" />
              API Gateway Configuration
            </CardTitle>
            <CardDescription>
              All browser traffic routes strictly through the single API Gateway.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
              <span className="text-[var(--text-muted)]">Gateway Base URL</span>
              <span className="font-mono font-semibold">{env.apiBaseUrl}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
              <span className="text-[var(--text-muted)]">
                Direct Microservice Calls
              </span>
              <StatusBadge variant="success" label="Disabled (Gateway Only)" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="h-4 w-4 text-[var(--admin-accent)]" />
              Appearance &amp; Polling
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
              <span>Theme Mode (Light / Dark / System)</span>
              <ThemeToggle />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Dashboard &amp; Fraud Polling Intervals
              </span>
              <span className="font-mono text-[var(--text-secondary)]">
                {POLLING_INTERVALS.FRAUD_ALERTS_MS / 1000}s alerts ·{' '}
                {POLLING_INTERVALS.STANDARD_DASHBOARD_MS / 1000}s overview
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
