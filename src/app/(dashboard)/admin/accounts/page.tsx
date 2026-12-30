'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable'
import { PageShell } from '@/components/layout/PageShell'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { AdminUserFilter } from '@/components/forms/AdminUserFilter'
import { useAuth } from '@/hooks/useAuth'
import * as adminOpsApi from '@/api/admin-ops'
import type { TradingAccount } from '@/types/api'

const columns: DataTableColumn<TradingAccount>[] = [
  { key: 'owner', label: 'Owner', render: (_value, row) => row.owner?.name ?? '—' },
  { key: 'account_name', label: 'Account' },
  { key: 'app_name', label: 'Broker' },
  {
    key: 'is_terminal_on',
    label: 'Terminal',
    render: (value) => <StatusBadge status={value ? 'active' : 'inactive'} />,
  },
  {
    key: 'id',
    label: 'Details',
    render: (_value, row) => (
      <Link href={`/admin/accounts/${row.id}`} className="font-medium text-primary hover:underline">
        View
      </Link>
    ),
  },
]

export default function AdminAccountsPage() {
  const { hasHydrated, hasRole } = useAuth()
  const [userId, setUserId] = useState('')
  const { data, isLoading } = useQuery({
    queryKey: ['admin-accounts', userId],
    queryFn: () => adminOpsApi.listAdminAccounts(userId ? Number(userId) : undefined),
    enabled: hasHydrated && hasRole('admin'),
  })

  if (!hasHydrated) return <PageShell title="All accounts" isLoading />
  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  return (
    <PageShell title="All accounts" description="Read-only view of every trading account">
      <div className="mb-4 max-w-sm">
        <AdminUserFilter value={userId} onChange={setUserId} enabled />
      </div>
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        isEmpty={!isLoading && (data?.length ?? 0) === 0}
        emptyText="No trading accounts"
      />
    </PageShell>
  )
}
