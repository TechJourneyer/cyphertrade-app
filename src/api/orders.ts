import { apiDownload, apiGet, apiList } from './client'
import type { ActivityLog, Order, PaginationMeta } from '@/types/api'

export interface OrdersListResponse {
  data: Order[]
  meta: PaginationMeta
}

export interface OrderFilters {
  status?: string
  bot_id?: number
  account_id?: number
  user_id?: number
  symbol?: string
  date?: string
  date_from?: string
  date_to?: string
}

/**
 * List orders with filters
 */
export async function list(page = 1, perPage = 20, filters?: OrderFilters): Promise<OrdersListResponse> {
  return apiList<Order>('/orders', { page, per_page: perPage, ...filters })
}

/**
 * Get order detail
 */
export async function get(id: number): Promise<Order> {
  return apiGet<Order>(`/orders/${id}`)
}

/**
 * Get order logs
 */
export async function logs(id: number): Promise<ActivityLog[]> {
  return apiGet<ActivityLog[]>(`/orders/${id}/logs`)
}

export async function exportCsv(filters?: OrderFilters): Promise<{ truncated: boolean; limit: number }> {
  return apiDownload('/orders/export', filters, 'orders.csv')
}
