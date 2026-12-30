import { apiGet } from './client'
import type { TradingAccount } from '@/types/api'

export interface SessionHealth {
  market_open: boolean
  accounts: Array<{
    id: number
    name: string
    user_id?: number
    owner?: string | null
    terminal_on: boolean
    auth_status: string | number | null
    expires_at: string | null
  }>
  bots: Array<{
    id: number
    name: string
    user_id?: number
    owner?: string | null
    account?: string | null
    status: number | string
    strategy: string | null
    per_trade_limit: number | null
    max_investment_limit: number | null
  }>
  entries_blocked: unknown
  square_off: unknown
  failed_jobs_today: number | null
  note: string
}

export interface ExplainDayResult {
  symbol: string
  date: string
  strategy: string
  expected: Record<string, unknown>
  live: Record<string, unknown>
  how_to_read?: string
}

export interface FailedJobRow {
  id: number
  uuid: string | null
  job: string
  queue: string
  failed_at: string
  exception: string | null
}

export function getSessionHealth() {
  return apiGet<SessionHealth>('/admin/session-health')
}

export function explainDay(symbol: string, date: string) {
  return apiGet<ExplainDayResult>('/admin/explain-day', { symbol, date })
}

export function searchLogs(date: string, text: string, channel?: string) {
  return apiGet<{ files: string[]; lines: string[] }>('/admin/logs', { date, text, channel })
}

export function listFailedJobs() {
  return apiGet<FailedJobRow[]>('/admin/failed-jobs')
}

export function listAdminAccounts(userId?: number) {
  return apiGet<TradingAccount[]>('/admin/trading-accounts', userId ? { user_id: userId } : undefined)
}
