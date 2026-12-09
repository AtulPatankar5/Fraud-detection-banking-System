import { Bell, Mail, MessageSquare, ShieldAlert } from 'lucide-react'

import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useNotificationFeedQuery,
  useNotificationPreferencesQuery,
} from '@/hooks/queries'
import { CustomerLayout } from '@/layouts'
import { useAuthStore } from '@/store'

export function CustomerNotificationsPage() {
  useDocumentTitle('Notifications')
  const user = useAuthStore((state) => state.user)

  const feedQuery = useNotificationFeedQuery(false)
  const prefsQuery = useNotificationPreferencesQuery(user?.email)

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <PageHeader
          title="Notifications & Preferences"
          description="Transaction alerts, OTP verification notices, and channel preferences."
        />

        {feedQuery.error && (
          <ApiBoundaryBanner
            error={feedQuery.error}
            endpointLabel="GET /api/v1/notifications"
            expectedContract="ApiResponse<NotificationFeedItem[]>"
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="h-4 w-4 text-[var(--customer-accent)]" />
                Delivery Channels
              </CardTitle>
              <CardDescription>
                Preferences fetched from Notification Service when routed via
                Gateway.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {prefsQuery.error && (
                <ApiBoundaryBanner
                  error={prefsQuery.error as never}
                  endpointLabel="GET /api/v1/notifications/preferences"
                />
              )}

              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="flex items-center gap-2 text-xs font-medium">
                  <Mail className="h-4 w-4 text-[var(--text-muted)]" />
                  Email Alerts
                </span>
                <StatusBadge
                  variant={prefsQuery.data?.emailEnabled ? 'success' : 'neutral'}
                  label={
                    prefsQuery.data
                      ? prefsQuery.data.emailEnabled
                        ? 'Enabled'
                        : 'Disabled'
                      : 'Unavailable'
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="flex items-center gap-2 text-xs font-medium">
                  <MessageSquare className="h-4 w-4 text-[var(--text-muted)]" />
                  SMS Alerts
                </span>
                <StatusBadge
                  variant={prefsQuery.data?.smsEnabled ? 'success' : 'neutral'}
                  label={
                    prefsQuery.data
                      ? prefsQuery.data.smsEnabled
                        ? 'Enabled'
                        : 'Disabled'
                      : 'Unavailable'
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] p-3">
                <span className="flex items-center gap-2 text-xs font-medium">
                  <ShieldAlert className="h-4 w-4 text-[var(--text-muted)]" />
                  Fraud Verification Alerts
                </span>
                <StatusBadge
                  variant={prefsQuery.data?.fraudAlerts ? 'success' : 'neutral'}
                  label={
                    prefsQuery.data
                      ? prefsQuery.data.fraudAlerts
                        ? 'Enabled'
                        : 'Disabled'
                      : 'Unavailable'
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notification Categories</CardTitle>
              <CardDescription>
                Real-time events delivered via SMTP/Notification Service.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs text-[var(--text-secondary)]">
              <div className="rounded-lg border border-[var(--border-default)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Transaction Notifications
                </p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  Debit/credit receipts and SAGA refund notices.
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-default)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Fraud Verification Notifications
                </p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  6-digit OTP dispatches and security freeze alerts.
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-default)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Account &amp; Payment Notifications
                </p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  Account creation confirmations and Razorpay payment status.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </CustomerLayout>
  )
}
