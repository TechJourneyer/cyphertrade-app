'use client'

import { useQuery } from '@tanstack/react-query'
import { getMarketFeedStatus } from '@/api/market'
import { cn } from '@/lib/utils'

const dotClass: Record<string, string> = {
  streaming: 'bg-success',
  connecting: 'bg-warning',
  idle: 'bg-muted-foreground',
  error: 'bg-destructive',
  down: 'bg-destructive',
}

export function PriceFeedStatus() {
  const { data } = useQuery({
    queryKey: ['market-feed'],
    queryFn: getMarketFeedStatus,
    refetchInterval: 15_000,
    staleTime: 10_000,
  })

  if (!data) {
    return null
  }

  const attention = data.state === 'error' || data.state === 'down' || data.state === 'connecting'

  return (
    <div className="flex items-center gap-1.5" title={data.detail}>
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          dotClass[data.state] ?? 'bg-muted-foreground',
          data.state === 'streaming' && 'animate-pulse',
        )}
      />
      <span className={cn('text-xs', attention ? 'text-foreground' : 'text-muted-foreground')}>
        Prices {data.label}
      </span>
    </div>
  )
}
