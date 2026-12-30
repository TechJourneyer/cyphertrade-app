'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import {
  Bot,
  TrendingUp,
  ClipboardList,
  Activity,
  RefreshCw,
  Clock,
  Pause,
  Play,
} from 'lucide-react'
import { getDashboard } from '@/api/dashboard'
import { createOpsLinks } from '@/api/ops'
import { useAuth } from '@/hooks/useAuth'
import * as botsApi from '@/api/bots'
import { useLiveMarketPolling } from '@/hooks/useLiveMarketPolling'
import { useTradingAccount } from '@/hooks/useTradingAccount'
import { useToast } from '@/hooks/useToast'
import { PageShell } from '@/components/layout/PageShell'
import { LiveSessionTrades } from '@/components/dashboard/LiveSessionTrades'
import { PriceFeedStatus } from '@/components/dashboard/PriceFeedStatus'
import { SetupChecklistPanel, SetupStatusButton } from '@/components/dashboard/SetupChecklist'
import { StatCard } from '@/components/data-display/StatCard'
import { StaleIndicator } from '@/components/data-display/StaleIndicator'
import { ErrorState } from '@/components/data-display/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn, formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import type { Bot as BotType, DashboardData } from '@/types/api'

export default function DashboardPage() {
  const { activeAccount, activeAccountId, hasAccounts, isAllAccounts } = useTradingAccount()
  const { hasRole } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [openingOps, setOpeningOps] = useState<'horizon' | 'log_viewer' | null>(null)
  const [setupOpen, setSetupOpen] = useState(false)

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === '#setup') setSetupOpen(true)
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [])

  function toggleSetup() {
    setSetupOpen((current) => {
      const next = !current
      const url = `${window.location.pathname}${window.location.search}${next ? '#setup' : ''}`
      window.history.replaceState(null, '', url)
      return next
    })
  }

  async function openOps(tool: 'horizon' | 'log_viewer') {
    setOpeningOps(tool)
    try {
      const links = await createOpsLinks()
      window.location.assign(links[tool])
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not open the tool',
        description: err instanceof Error ? err.message : 'Request failed.',
      })
      setOpeningOps(null)
    }
  }

  const {
    data,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['dashboard', activeAccountId],
    queryFn: () => getDashboard(activeAccountId),
    enabled: hasAccounts || isAllAccounts,
    staleTime: 30_000,
  })

  const isAdmin = hasRole('admin')
  const { data: botsResponse } = useQuery({
    queryKey: ['bots', 'kill-switch', isAdmin ? 'all' : activeAccountId],
    queryFn: () => botsApi.list(1, 50, isAdmin ? undefined : { account_id: activeAccountId ?? undefined }),
    enabled: isAdmin || hasAccounts || isAllAccounts,
    staleTime: 15_000,
  })

  const bots: BotType[] = botsResponse?.data ?? []

  const toggleBot = useMutation({
    mutationFn: (bot: BotType) => {
      if (bot.status === 1 && !window.confirm(`Pause ${bot.name}? New entries stop. Open positions still monitor until square-off.`)) {
        return Promise.reject(new Error('cancelled'))
      }
      return bot.status === 1 ? botsApi.pause(bot.id) : botsApi.resume(bot.id)
    },
    onSuccess: (_data, bot) => {
      queryClient.invalidateQueries({ queryKey: ['bots'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast({
        title: bot.status === 1 ? 'Bot paused' : 'Bot resumed',
        description: bot.status === 1
          ? 'New entries and initiate trades are stopped. Open positions still monitor until square-off.'
          : 'Only one bot can be active for this user. Initiate and entry crons will run again.',
      })
    },
    onError: (err: Error, bot) => {
      if (err.message === 'cancelled') return
      toast({
        variant: 'destructive',
        title: bot.status === 1 ? 'Could not pause bot' : 'Could not resume bot',
        description: err.message || 'Could not update bot status.',
      })
    },
  })

  const { ticks, isStale, isPending: liveMarketPending } = useLiveMarketPolling()

  const lastSyncLabel = data?.last_sync_at
    ? new Date(data.last_sync_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null

  if (isError) {
    return (
      <ErrorState
        title="Could not load dashboard"
        message="Check your connection or try again."
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <PageShell
      title="Dashboard"
      description={
        isAllAccounts
          ? 'Portfolio-wide overview across all trading accounts'
          : hasAccounts
          ? `Overview for selected account: ${activeAccount?.account_name ?? '—'}`
          : 'Add a trading account from top bar to view account-specific dashboard metrics'
      }
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
          <div className="flex items-center gap-3">
            <PriceFeedStatus />

            {/* Market status */}
            {isPending ? (
              <Skeleton className="h-5 w-20" />
            ) : (
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-muted-foreground" />
                <StatusBadge status={data?.market_status ?? 'closed'} />
                <span className="text-xs text-muted-foreground">{data?.market_status_label}</span>
              </div>
            )}

            {/* Last sync */}
            {lastSyncLabel && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {lastSyncLabel}
              </div>
            )}

            <SetupStatusButton open={setupOpen} onToggle={toggleSetup} />

            <button
              onClick={() => refetch()}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-ring"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isPending && 'animate-spin')} />
              Refresh
            </button>
          </div>
        }
      >

      {setupOpen && <SetupChecklistPanel onClose={toggleSetup} />}

      {data?.oauth_required && (
        <div
          role="alert"
          className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm"
        >
          <p className="font-medium text-warning">
            {data.morning_oauth_alert ? 'Morning alert: broker terminal is off' : 'Broker terminal is off'}
          </p>
          <p className="mt-1 text-muted-foreground">
            {data.morning_oauth_alert
              ? 'Connect Upstox before 09:15 IST. Order jobs will skip until OAuth is complete.'
              : 'Order jobs skip until OAuth is complete. The token normally expires at 03:30 IST the next morning.'}
          </p>
          <Link
            href={activeAccount ? `/trading-accounts/${activeAccount.id}/edit` : '/trading-accounts'}
            className="mt-2 inline-flex text-xs font-medium text-warning underline-offset-2 hover:underline"
          >
            Connect terminal
          </Link>
        </div>
      )}

      {(data?.funds?.length ?? 0) > 0 && (
        <FundsSnapshot rows={data?.funds ?? []} />
      )}

      {(data?.pending_after_cutoff ?? 0) > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm"
        >
          <p className="font-medium text-warning">
            {data?.pending_after_cutoff} entry still not filled after 10:45
          </p>
          <p className="mt-1 text-muted-foreground">
            SMA44 does not open new entries after 09:30. Check these trades before leaving the screen.
          </p>
          <Link href="/trades" className="mt-2 inline-flex text-xs font-medium text-warning underline-offset-2 hover:underline">
            Open trades
          </Link>
        </div>
      )}

      {(data?.failed_jobs_today ?? 0) > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
        >
          <p className="font-medium text-destructive">
            {data?.failed_jobs_today} failed job{data?.failed_jobs_today === 1 ? '' : 's'} today
          </p>
          <p className="mt-1 text-muted-foreground">
            Latest: {data?.last_failed_job ?? 'unknown'}
            {data?.last_failed_at ? ` at ${new Date(data.last_failed_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
          {hasRole('admin') && (
            <Link href="/admin/failed-jobs" className="mt-2 inline-flex text-xs font-medium text-destructive underline-offset-2 hover:underline">
              Open failed jobs
            </Link>
          )}
        </div>
      )}

      {data?.square_off && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            data.square_off.status === 'failed'
              ? 'border-destructive/40 bg-destructive/10'
              : 'border-border bg-surface-1'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Square-off</p>
          <p className="mt-1 font-medium">
            {data.square_off.status === 'pending' && 'Has not reported yet'}
            {data.square_off.status === 'clear' && 'Square-off finished: nothing was open'}
            {data.square_off.status === 'ok' && `Square-off finished: ${data.square_off.closed_success} closed`}
            {data.square_off.status === 'failed' && `Square-off: ${data.square_off.closed_failed} of ${data.square_off.total} failed`}
          </p>
          {data.square_off.status === 'failed' && (
            <p className="mt-1 text-muted-foreground">Close the leftover positions in Upstox.</p>
          )}
        </div>
      )}

      {data?.entries_blocked && (
        <div role="alert" className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <p className="font-medium text-warning">New buys are being skipped</p>
          <p className="mt-1 text-muted-foreground">
            {data.entries_blocked_reason ?? 'The live quote was missing or too old.'}
          </p>
        </div>
      )}

      {(data?.sync_alerts ?? []).some((item) => item.stale) && (
        <div role="alert" className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <p className="font-medium text-warning">A sync is more than 5 minutes behind</p>
          <ul className="mt-1 text-muted-foreground">
            {(data?.sync_alerts ?? []).filter((item) => item.stale).map((item) => (
              <li key={item.name}>
                {item.name}: {item.last_success_at ? `last success ${new Date(item.last_success_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'no success today'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {data?.day_strip && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ['Signals', data.day_strip.signals],
            ['Pending', data.day_strip.pending],
            ['Open', data.day_strip.open],
            ['Rejected', data.day_strip.rejected],
            ['Failed jobs', data.day_strip.failed_jobs],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-border bg-surface-1 px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
              <p className="font-mono text-lg font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}

      {bots.length > 0 && (
        <div className="rounded-lg border border-border bg-surface-1 px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Kill switch
            </p>
            <Link href="/bots" className="text-xs text-muted-foreground hover:text-foreground">
              Manage bots
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            {bots.map((bot) => {
              const isActive = bot.status === 1
              return (
                <div key={bot.id} className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{bot.name}</p>
                    <StatusBadge status={isActive ? 'active' : 'paused'} />
                    {(() => {
                      const cap = data?.capital?.find((row) => row.id === bot.id)
                      if (!cap || cap.max <= 0) return null
                      const pct = Math.min(100, Math.round((cap.committed / cap.max) * 100))
                      return (
                        <div className="mt-2 max-w-xs">
                          <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                            <span>{formatCurrency(cap.committed, 0)} used</span>
                            <span>{formatCurrency(cap.max, 0)} max</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={isActive ? 'destructive' : 'default'}
                    loading={toggleBot.isPending && toggleBot.variables?.id === bot.id}
                    onClick={() => toggleBot.mutate(bot)}
                  >
                    {isActive ? <Pause size={13} /> : <Play size={13} />}
                    {isActive ? 'Pause' : 'Resume'}
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      )}

  

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Bots"
          value={data?.active_bots}
          icon={Bot}
          loading={isPending}
        />
        <StatCard
          label="Today's Trades"
          value={data?.today_trades}
          icon={TrendingUp}
          loading={isPending}
        />
        <StatCard
          label="Today's P&L"
          value={data?.today_pnl}
          icon={Activity}
          currency
          loading={isPending}
          mono
        />
        <StatCard
          label="Filled Orders"
          value={data?.filled_orders}
          icon={ClipboardList}
          loading={isPending}
        />
      </div>

      {/* Second row — live market session + recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface-1 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live market session
            </p>
            {isStale && (
              <StaleIndicator
                isStale={isStale}
                note="Buys are skipped only when the REST quote at place time is missing or the last trade is older than 60 seconds."
              />
            )}
          </div>
          {liveMarketPending ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : ticks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No active instrument data yet. Live prices will appear once you start trading.
            </p>
          ) : (
            <div className="space-y-2">
              {ticks.slice(0, 6).map((tick) => {
                const linked = (data?.session_trades ?? []).filter(
                  (trade) => trade.instrument_key === tick.instrument_key,
                )
                return (
                  <div key={tick.instrument_key} className="flex items-center justify-between gap-3 rounded bg-surface-2 p-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{tick.trading_symbol}</p>
                      <p className="truncate text-xs text-muted-foreground">{tick.name}</p>
                      {linked.length > 0 && (
                        <p className="mt-1 flex flex-wrap gap-x-2 text-xs">
                          {linked.map((trade) => (
                            <Link
                              key={trade.trade_id}
                              href={`/trades/${trade.trade_id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              Trade {trade.trade_id}
                            </Link>
                          ))}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-mono">₹{tick.last_price.toFixed(2)}</p>
                      <p className={`text-xs font-mono ${tick.change_percent > 0 ? 'text-gain' : 'text-loss'}`}>
                        {tick.change_percent > 0 ? '+' : ''}{tick.change_percent.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <LiveSessionTrades
            trades={data?.session_trades ?? []}
            ticks={ticks}
            isLoading={isPending}
          />
        </div>

        {/* Recent activity placeholder */}
        <div className="bg-surface-1 rounded-lg p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Recent Activity
          </p>
          {isPending ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (data?.recent_activity?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">
              No recent trades or orders yet.
            </p>
          ) : (
            <div className="space-y-2">
              {(data?.recent_activity ?? []).map((item) => (
                <Link
                  key={`${item.kind}-${item.id}`}
                  href={item.kind === 'trade' ? `/trades/${item.id}` : `/orders/${item.id}`}
                  className="flex items-center justify-between gap-3 rounded bg-surface-2 p-2 text-sm hover:bg-secondary"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.symbol ?? item.kind}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.kind} · {item.label ?? '—'}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    {item.pnl != null && (
                      <p className={`font-mono ${item.pnl >= 0 ? 'text-gain' : 'text-loss'}`}>
                        {formatCurrency(item.pnl)}
                      </p>
                    )}
                    {item.at ? new Date(item.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  )
}

function FundsSnapshot({ rows }: { rows: DashboardData['funds'] }) {
  const short = rows.some((row) => !row.stale && (row.shortfall ?? 0) > 0)

  return (
    <div
      role={short ? 'alert' : undefined}
      className={cn(
        'rounded-lg border px-4 py-3 text-sm',
        short ? 'border-warning/40 bg-warning/10' : 'border-border bg-surface-1',
      )}
    >
      <p className={cn('font-medium', short ? 'text-warning' : 'text-foreground')}>
        {short ? 'Not enough funds for active bots' : 'Funds for active bots'}
      </p>
      <ul className="mt-2 space-y-1 text-muted-foreground">
        {rows.map((row) => (
          <li key={row.account_id}>
            {row.stale
              ? `${row.account_name}: not checked this morning.`
              : `${row.account_name}: available ${formatCurrency(row.available)}, still needed ${formatCurrency(row.still_needed)}, short ${formatCurrency(row.shortfall)}. Checked ${fundsCheckedLabel(row.checked_at)}.${row.error === 'terminal off' ? ' Funds were not checked because the terminal is off.' : ''}${row.error && row.error !== 'terminal off' ? ' Funds check failed.' : ''}`}
          </li>
        ))}
      </ul>
    </div>
  )
}

function fundsCheckedLabel(value: string | null): string {
  if (!value) return 'not yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'not yet'
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}
