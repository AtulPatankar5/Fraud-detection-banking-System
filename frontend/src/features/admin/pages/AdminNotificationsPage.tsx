import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'

import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import { Button, Card, CardContent, Input } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useNotificationFeedQuery,
  useNotificationPreferencesQuery,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import type { NotificationFeedItem } from '@/types'

export function AdminNotificationsPage() {
  useDocumentTitle('Notification Management')
  const feedQuery = useNotificationFeedQuery(false)
  const [emailInput, setEmailInput] = useState('')
  const [queriedEmail, setQueriedEmail] = useState<string | undefined>(
    undefined,
  )
  const prefsQuery = useNotificationPreferencesQuery(queriedEmail)

  const columns: ColumnDef<NotificationFeedItem, unknown>[] = useMemo(
    () => [
      { accessorKey: 'recipient', header: 'Recipient' },
      { accessorKey: 'type', header: 'Type' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            variant={
              row.original.status === 'SENT'
                ? 'success'
                : row.original.status === 'FAILED'
                  ? 'critical'
                  : 'warning'
            }
            label={row.original.status}
          />
        ),
      },
      { accessorKey: 'createdAt', header: 'Created Date' },
      { accessorKey: 'deliveryAttempts', header: 'Delivery Attempts' },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Notification Management"
          description="Monitor email delivery attempts, DLT retries, and recipient preferences."
        />

        {feedQuery.error && (
          <ApiBoundaryBanner
            error={feedQuery.error}
            endpointLabel="GET /api/v1/notifications"
            expectedContract="Route /api/v1/notifications/** through API Gateway + add notification history query endpoint."
          />
        )}

        <Card>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Check preferences by customer email..."
                className="pl-9"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQueriedEmail(emailInput.trim() || undefined)}
            >
              Lookup Preferences
            </Button>
            {prefsQuery.data && (
              <div className="flex flex-wrap gap-2 text-xs">
                <StatusBadge
                  variant={prefsQuery.data.emailEnabled ? 'success' : 'neutral'}
                  label={`Email: ${prefsQuery.data.emailEnabled}`}
                />
                <StatusBadge
                  variant={prefsQuery.data.fraudAlerts ? 'success' : 'neutral'}
                  label={`Fraud Alerts: ${prefsQuery.data.fraudAlerts}`}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={[]}
          emptyTitle="Notification delivery log pending"
          emptyDescription="Expose Notification Service routes through API Gateway to display live SMTP delivery logs."
        />
      </div>
    </AdminLayout>
  )
}
