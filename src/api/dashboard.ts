import { apiGet } from './client'
import type { DashboardData, SessionTrade } from '@/types/api'

type FundsSnapshot = DashboardData['funds']

interface RawDashboardResponse {
  bots?: {
    active?: number
    total?: number
  }
  trading_accounts?: {
    active_terminals?: number
    total?: number
  }
  today_summary?: {
    total_trades?: number
    total_profit?: number
    filled_orders?: number
  }
  market?: {
    is_open?: boolean
    last_sync?: string | null
  }
  active_bots?: number
  active_terminals?: number
  oauth_required?: boolean
  morning_oauth_alert?: boolean
  token_expires_at?: string | null
  today_trades?: number
  today_pnl?: number
  filled_orders?: number
  market_status?: 'open' | 'closed' | 'holiday'
  market_status_label?: string
  last_sync_at?: string | null
  pending_after_cutoff?: number
  failed_jobs_today?: number
  last_failed_job?: string | null
  last_failed_at?: string | null
  square_off?: {
    status: 'pending' | 'clear' | 'ok' | 'failed'
    total: number
    closed_success: number
    closed_failed: number
    ran_at: string | null
  } | null
  entries_blocked?: boolean
  entries_blocked_reason?: string | null
  capital?: Array<{ id: number; name: string; active: boolean; committed: number; max: number }>
  funds?: FundsSnapshot
  day_strip?: { signals: number; pending: number; open: number; rejected: number; failed_jobs: number }
  session_trades?: SessionTrade[]
  recent_activity?: DashboardData['recent_activity']
  sync_alerts?: Array<{ name: string; last_success_at: string | null; stale: boolean }>
}

export async function getDashboard(accountId?: number | null): Promise<DashboardData> {
  const raw = await apiGet<RawDashboardResponse>('/dashboard', accountId ? { account_id: accountId } : undefined)

  const marketStatus = raw.market_status ?? (raw.market?.is_open ? 'open' : 'closed')

  return {
    active_bots: raw.active_bots ?? raw.bots?.active ?? 0,
    active_terminals: raw.active_terminals ?? raw.trading_accounts?.active_terminals ?? 0,
    oauth_required: Boolean(raw.oauth_required),
    morning_oauth_alert: Boolean(raw.morning_oauth_alert),
    token_expires_at: raw.token_expires_at ?? null,
    today_trades: raw.today_trades ?? raw.today_summary?.total_trades ?? 0,
    today_pnl: raw.today_pnl ?? raw.today_summary?.total_profit ?? 0,
    filled_orders: raw.filled_orders ?? raw.today_summary?.filled_orders ?? 0,
    market_status: marketStatus,
    market_status_label: raw.market_status_label ?? marketStatus.charAt(0).toUpperCase() + marketStatus.slice(1),
    last_sync_at: raw.last_sync_at ?? raw.market?.last_sync ?? null,
    pending_after_cutoff: raw.pending_after_cutoff ?? 0,
    failed_jobs_today: raw.failed_jobs_today ?? 0,
    last_failed_job: raw.last_failed_job ?? null,
    last_failed_at: raw.last_failed_at ?? null,
    square_off: raw.square_off ?? null,
    entries_blocked: Boolean(raw.entries_blocked),
    entries_blocked_reason: raw.entries_blocked_reason ?? null,
    capital: raw.capital ?? [],
    funds: raw.funds ?? [],
    day_strip: raw.day_strip ?? { signals: 0, pending: 0, open: 0, rejected: 0, failed_jobs: 0 },
    session_trades: raw.session_trades ?? [],
    recent_activity: raw.recent_activity ?? [],
    sync_alerts: raw.sync_alerts ?? [],
  }
}
