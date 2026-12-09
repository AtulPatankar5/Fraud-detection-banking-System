import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'

import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import { Card, CardContent, Input } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { useAdminAuditLogsQuery } from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import type { AuditLogEntry } from '@/types'

export function AdminAuditLogsPage() {
  useDocumentTitle('Audit Logs')
  const auditQuery = useAdminAuditLogsQuery()
  const [search, setSearch] = useState('')

  const columns: ColumnDef<AuditLogEntry, unknown>[] = useMemo(
    () => [
      { accessorKey: 'eventId', header: 'Event ID' },
      { accessorKey: 'user', header: 'User' },
      { accessorKey: 'action', header: 'Action' },
      { accessorKey: 'resource', header: 'Resource' },
      { accessorKey: 'ipAddress', header: 'IP Address' },
      { accessorKey: 'timestamp', header: 'Timestamp' },
      {
        accessorKey: 'result',
        header: 'Result',
        cell: ({ row }) => (
          <StatusBadge
            variant={row.original.result === 'SUCCESS' ? 'success' : 'critical'}
            label={row.original.result}
          />
        ),
      },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          description="Immutable security, gateway authentication, and administrative action trail."
        />

        {auditQuery.error && (
          <ApiBoundaryBanner
            error={auditQuery.error}
            endpointLabel="GET /api/v1/admin/audit-logs"
            expectedContract="ApiResponse<AuditLogEntry[]>"
          />
        )}

        <Card>
          <CardContent className="p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by user, action, or resource..."
                className="pl-9"
              />
            </div>
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={[]}
          globalFilter={search}
          emptyTitle="Audit log stream pending backend endpoint"
          emptyDescription="Once GET /api/v1/admin/audit-logs is exposed on the backend, security and gateway events will render here."
        />
      </div>
    </AdminLayout>
  )
}
