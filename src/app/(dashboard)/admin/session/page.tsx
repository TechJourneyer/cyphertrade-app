'use client'

import { useQuery } from '@tanstack/react-query'
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable'
import { PageShell } from '@/components/layout/PageShell'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { useAuth } from '@/hooks/useAuth'
import * as adminOpsApi from '@/api/admin-ops'
import type { SessionHealth } from '@/api/admin-ops'

type AccountRow = SessionHealth['accounts'][number]
type BotRow = SessionHealth['bots'][number]

const accountColumns: DataTableColumn<AccountRow>[] = [
  { key: 'owner', label: 'Owner', render: (value) => (value ? String(value) : '—') },
  { key: 'name', label: 'Account' },
  {
    key: 'terminal_on',
    label: 'Terminal',
    render: (value) => <StatusBadge status={value ? 'active' : 'inactive'} />,
  },
  { key: 'expires_at', label: 'Expires', render: (value) => (value ? String(value) : '—') },
]

const botColumns: DataTableColumn<BotRow>[] = [
  { key: 'owner', label: 'Owner', render: (value) => (value ? String(value) : '—') },
  { key: 'name', label: 'Bot' },
  { key: 'account', label: 'Account', render: (value) => (value ? String(value) : '—') },
  { key: 'strategy', label: 'Strategy', render: (value) => (value ? String(value) : '—') },
  {
    key: 'status',
    label: 'Status',
    render: (value) => <StatusBadge status={Number(value) === 1 ? 'active' : 'paused'} />,
  },
]

export default function AdminSessionPage() {
  const { hasHydrated, hasRole } = useAuth()
  const { data, isLoading } = useQuery({
    queryKey: ['admin-session-health'],
    queryFn: adminOpsApi.getSessionHealth,
    enabled: hasHydrated && hasRole('admin'),
    refetchInterval: 30_000,
  })

  if (!hasHydrated) return <PageShell title="Session" isLoading />
  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  return (
    <PageShell title="Session" description="Terminals and bots for every user in the current session">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface-1 px-4 py-3 text-sm">
          Market {data?.market_open ? 'open' : 'closed'}
        </div>
        <div className="rounded-lg border border-border bg-surface-1 px-4 py-3 text-sm">
          Failed jobs today: {data?.failed_jobs_today ?? '—'}
        </div>
        <div className="rounded-lg border border-border bg-surface-1 px-4 py-3 text-sm">
          {data?.note ?? 'Loading session…'}
        </div>
      </div>
      <h2 className="mb-2 text-sm font-semibold">Accounts</h2>
      <DataTable
        columns={accountColumns}
        data={data?.accounts ?? []}
        isLoading={isLoading}
        isEmpty={!isLoading && (data?.accounts.length ?? 0) === 0}
        emptyText="No trading accounts"
      />
      <h2 className="mb-2 mt-6 text-sm font-semibold">Bots</h2>
      <DataTable
        columns={botColumns}
        data={data?.bots ?? []}
        isLoading={isLoading}
        isEmpty={!isLoading && (data?.bots.length ?? 0) === 0}
        emptyText="No bots"
      />
    </PageShell>
  )
}
