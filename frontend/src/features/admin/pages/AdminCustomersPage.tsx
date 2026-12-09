import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'

import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import { DataTable } from '@/components/tables'
import { Card, CardContent, Input } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { useAdminCustomersQuery } from '@/hooks/queries'
import { AdminLayout } from '@/layouts'
import type { AdminCustomerSummary } from '@/types'

export function AdminCustomersPage() {
  useDocumentTitle('Customer Management')
  const customersQuery = useAdminCustomersQuery()
  const [search, setSearch] = useState('')

  const columns: ColumnDef<AdminCustomerSummary, unknown>[] = useMemo(
    () => [
      { accessorKey: 'userId', header: 'User ID' },
      { accessorKey: 'fullName', header: 'Full Name' },
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'role', header: 'Role' },
      { accessorKey: 'accountCount', header: 'Accounts' },
      {
        accessorKey: 'enabled',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            variant={row.original.enabled ? 'success' : 'critical'}
            label={row.original.enabled ? 'Enabled' : 'Disabled'}
          />
        ),
      },
      { accessorKey: 'createdAt', header: 'Registered' },
    ],
    [],
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Customer Management"
          description="Search registered banking customers, account holdings, and profile status."
        />

        {customersQuery.error && (
          <ApiBoundaryBanner
            error={customersQuery.error}
            endpointLabel="GET /api/v1/admin/customers"
            expectedContract="ApiResponse<AdminCustomerSummary[]>"
          />
        )}

        <Card>
          <CardContent className="p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name or email..."
                className="pl-9"
              />
            </div>
          </CardContent>
        </Card>

        <DataTable
          columns={columns}
          data={[]}
          globalFilter={search}
          emptyTitle="Customer directory endpoint pending"
          emptyDescription="Add GET /api/v1/admin/customers on auth-service/admin-service to populate the customer table."
        />
      </div>
    </AdminLayout>
  )
}
