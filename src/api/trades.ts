import { apiDownload, apiGet, apiList } from './client'
import type { ActivityLog, Trade, PaginationMeta } from '@/types/api'

export interface TradesListResponse {
  data: Trade[]
  meta: PaginationMeta & {
    today_trades?: number
    today_pnl?: number
    range_trades?: number
    range_pnl?: number
    attention_count?: number
  }
}

export interface TradeFilters {
  status?: string
  bot_id?: number
  account_id?: number
  user_id?: number
  signal?: string
  symbol?: string
  date?: string
  date_from?: string
  date_to?: string
}

/**
 * List trades with filters
 */
export async function list(page = 1, perPage = 20, filters?: TradeFilters): Promise<TradesListResponse> {
  return apiList<Trade>('/trades', { page, per_page: perPage, ...filters }) as Promise<TradesListResponse>
}

/**
 * Get trade detail with orders
 */
export async function get(id: number): Promise<Trade> {
  return apiGet<Trade>(`/trades/${id}`)
}

/**
 * Get trade logs
 */
export async function logs(id: number): Promise<ActivityLog[]> {
  return apiGet<ActivityLog[]>(`/trades/${id}/logs`)
}

export async function exportCsv(filters?: TradeFilters): Promise<{ truncated: boolean; limit: number }> {
  return apiDownload('/trades/export', filters, 'trades.csv')
}
