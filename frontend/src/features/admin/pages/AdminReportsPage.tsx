import { useState } from 'react'
import { Download, FileSpreadsheet, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader, StatusBadge } from '@/components/common'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import {
  useAdminOverviewQuery,
  useGenerateReportMutation,
  useReportStatusQuery,
} from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import { accountApi } from '@/services/api'
import { useAuthStore, useWorkspaceStore } from '@/store'
import type { ApiClientError } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils'

const EMPTY_REPORT_IDS: string[] = []

export function AdminReportsPage() {
  useDocumentTitle('Reports & Analytics')
  const user = useAuthStore((state) => state.user)
  const userKey = user ? String(user.userId) : 'anon'
  const knownReportIds = useWorkspaceStore(
    (state) => state.knownReportIds[userKey] ?? EMPTY_REPORT_IDS,
  )

  const [activeReportId, setActiveReportId] = useState<string | null>(
    knownReportIds[0] ?? null,
  )
  const [downloading, setDownloading] = useState(false)

  const overviewQuery = useAdminOverviewQuery(false)
  const generateMutation = useGenerateReportMutation()
  const reportStatusQuery = useReportStatusQuery(activeReportId)

  const handleGenerate = async () => {
    const requestedBy = user?.email ?? 'admin'
    try {
      const report = await generateMutation.mutateAsync(requestedBy)
      setActiveReportId(report.id)
      toast.success(`Report ${report.id.slice(0, 8)}… queued (${report.status}).`)
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Failed to initiate report.')
    }
  }

  const handleDownload = async () => {
    if (!activeReportId) return
    setDownloading(true)
    try {
      const blob = await accountApi.downloadReport(activeReportId)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `account-report-${activeReportId}.csv`
      anchor.click()
      URL.revokeObjectURL(url)
      toast.success('CSV report downloaded.')
    } catch (err) {
      const apiError = err as ApiClientError
      toast.error(apiError.message || 'Download failed.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Reports & Statistics"
          description="Generate asynchronous CSV account reports via Account Service and review system statistics."
          actions={
            <Button
              onClick={() => void handleGenerate()}
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              Generate Account CSV Report
            </Button>
          }
        />

        {/* Async CSV Report Pipeline Card */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  Async Account Report Pipeline
                </CardTitle>
                <CardDescription>
                  Calls <code>POST /api/v1/accounts/reports</code>, polls{' '}
                  <code>/reports/&#123;id&#125;</code>, and downloads via{' '}
                  <code>/reports/&#123;id&#125;/download</code>.
                </CardDescription>
              </div>
              {reportStatusQuery.data && (
                <StatusBadge
                  variant={
                    reportStatusQuery.data.status === 'COMPLETED'
                      ? 'success'
                      : reportStatusQuery.data.status === 'FAILED'
                        ? 'critical'
                        : 'info'
                  }
                  label={reportStatusQuery.data.status}
                />
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {reportStatusQuery.data ? (
              <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-xs">
                  <p className="font-mono font-semibold">
                    Report ID: {reportStatusQuery.data.id}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Requested: {formatDateTime(reportStatusQuery.data.requestedAt)}{' '}
                    · Completed:{' '}
                    {formatDateTime(reportStatusQuery.data.completedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void reportStatusQuery.refetch()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </Button>
                  <Button
                    size="sm"
                    disabled={
                      reportStatusQuery.data.status !== 'COMPLETED' ||
                      downloading
                    }
                    onClick={() => void handleDownload()}
                  >
                    {downloading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Download CSV
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Click &ldquo;Generate Account CSV Report&rdquo; to trigger an
                async export job on Account Service.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Category Statistics Grid */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Account Statistics</CardTitle>
              <CardDescription>Live Account Service summary</CardDescription>
            </CardHeader>
            <CardContent className="text-xs space-y-1">
              <p>
                Total Accounts:{' '}
                <strong>{overviewQuery.data?.totalAccounts ?? '—'}</strong>
              </p>
              <p>
                Active Accounts:{' '}
                <strong>{overviewQuery.data?.activeAccounts ?? '—'}</strong>
              </p>
              <p>
                Aggregate Balance:{' '}
                <strong>
                  {overviewQuery.data
                    ? formatCurrency(Number(overviewQuery.data.totalBalance))
                    : '—'}
                </strong>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Transaction Reports</CardTitle>
              <CardDescription>Global volume summary</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-[var(--text-muted)]">
              Pending backend global transaction report endpoint.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Fraud Reports</CardTitle>
              <CardDescription>Velocity &amp; spike telemetry</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-[var(--text-muted)]">
              Pending Fraud Detection REST reporting API.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Customer &amp; Payment Stats
              </CardTitle>
              <CardDescription>Razorpay &amp; onboarding metrics</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-[var(--text-muted)]">
              Pending Customer &amp; Payment summary endpoints.
            </CardContent>
          </Card>
        </section>
      </div>
    </AdminLayout>
  )
}
