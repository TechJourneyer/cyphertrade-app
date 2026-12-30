'use client'

import { useQuery } from '@tanstack/react-query'
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable'
import { PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/hooks/useAuth'
import * as adminOpsApi from '@/api/admin-ops'
import { formatWhen } from '@/lib/utils'
import type { FailedJobRow } from '@/api/admin-ops'

const columns: DataTableColumn<FailedJobRow>[] = [
  { key: 'failed_at', label: 'Failed at', render: (value) => formatWhen(value) },
  { key: 'job', label: 'Job' },
  { key: 'queue', label: 'Queue' },
  {
    key: 'exception',
    label: 'Exception',
    render: (value) => (typeof value === 'string' && value !== '' ? value : '—'),
  },
]

export default function FailedJobsPage() {
  const { hasHydrated, hasRole } = useAuth()
  const { data, isLoading } = useQuery({
    queryKey: ['admin-failed-jobs'],
    queryFn: adminOpsApi.listFailedJobs,
    enabled: hasHydrated && hasRole('admin'),
  })

  if (!hasHydrated) return <PageShell title="Failed jobs" isLoading />
  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  return (
    <PageShell title="Failed jobs" description="Latest Horizon failures. Retry from Horizon if a job should run again.">
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        isEmpty={!isLoading && (data?.length ?? 0) === 0}
        emptyText="No failed jobs"
      />
    </PageShell>
  )
}
