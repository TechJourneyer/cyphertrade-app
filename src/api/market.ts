import { apiGet } from './client'
import type { LiveMarketTick } from '@/types/api'

export interface MarketFeedStatus {
  state: 'streaming' | 'connecting' | 'idle' | 'error' | 'down'
  label: string
  detail: string
  instruments: number
  watches: number
  reported_at: string | null
}

export async function getMarketFeedStatus(): Promise<MarketFeedStatus> {
  return apiGet<MarketFeedStatus>('/market/feed')
}

export async function getLiveMarket(): Promise<LiveMarketTick[]> {
  return apiGet<LiveMarketTick[]>('/market/live')
}

export async function getLiveMarketTick(instrumentKey: string): Promise<LiveMarketTick> {
  return apiGet<LiveMarketTick>(`/market/live/${encodeURIComponent(instrumentKey)}`)
}
