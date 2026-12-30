'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { PageShell } from '@/components/layout/PageShell'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { useAuth } from '@/hooks/useAuth'
import * as tradingAccountsApi from '@/api/trading-accounts'
import { formatCurrency } from '@/lib/utils'

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-0.5 break-words text-sm text-foreground">{children}</div>
    </div>
  )
}

export default function AdminAccountDetailPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  const { hasHydrated, hasRole } = useAuth()
  const query = useQuery({
    queryKey: ['trading-accounts', 'detail', id],
    queryFn: () => tradingAccountsApi.get(id),
    enabled: hasHydrated && hasRole('admin') && Number.isFinite(id),
  })

  if (!hasHydrated || query.isLoading) return <PageShell title="Account" isLoading />
  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  const account = query.data
  if (!account) {
    return (
      <PageShell title="Account" breadcrumbs={[{ label: 'All accounts', href: '/admin/accounts' }, { label: 'Missing' }]}>
        <p className="text-sm text-destructive">This account could not be loaded.</p>
      </PageShell>
    )
  }

  return (
    <PageShell
      title={account.account_name}
      description="Read-only. The owner connects the terminal from their own account page."
      breadcrumbs={[{ label: 'All accounts', href: '/admin/accounts' }, { label: account.account_name }]}
    >
      <section className="rounded-lg border border-border bg-card p-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Fact label="Owner">{account.owner?.name ?? '—'}</Fact>
          <Fact label="Email">{account.owner?.email ?? '—'}</Fact>
          <Fact label="Broker">{account.app_name}</Fact>
          <Fact label="Terminal">
            <StatusBadge status={account.is_terminal_on ? 'active' : 'inactive'} />
          </Fact>
          <Fact label="Available funds">{formatCurrency(account.fund?.available)}</Fact>
          <Fact label="Still needed">{formatCurrency(account.fund?.still_needed)}</Fact>
          <Fact label="Shortfall">{formatCurrency(account.fund?.shortfall)}</Fact>
        </div>
      </section>
    </PageShell>
  )
}
