import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import type { LiveMarketTick, SessionTrade } from '@/types/api'

function marketPrice(trade: SessionTrade, ticks: LiveMarketTick[]): number | null {
  const tick = ticks.find((item) => item.instrument_key === trade.instrument_key)
  if (tick && Number.isFinite(tick.last_price)) return tick.last_price
  return trade.current_price
}

export function sessionPnl(trade: SessionTrade, market: number | null): number | null {
  if (!trade.entry_filled) return null
  if (trade.pnl_realized) return trade.pnl
  if (market == null || trade.entry_basis == null || trade.filled_quantity < 1) return trade.pnl
  const diff = trade.signal === 'sell' ? trade.entry_basis - market : market - trade.entry_basis
  return Math.round((diff * trade.filled_quantity - trade.fees) * 100) / 100
}

function PriceFact({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-mono text-sm">{formatCurrency(value)}</p>
    </div>
  )
}

export function LiveSessionTrades({
  trades,
  ticks,
  isLoading,
}: {
  trades: SessionTrade[]
  ticks: LiveMarketTick[]
  isLoading: boolean
}) {
  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading session trades…</p>
  }

  if (trades.length === 0) {
    return <p className="text-sm text-muted-foreground">No trades in today&apos;s session yet.</p>
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Session trades
      </p>
      {trades.map((trade) => {
        const market = marketPrice(trade, ticks)
        const pnl = sessionPnl(trade, market)
        const symbol = trade.trading_symbol ?? trade.name ?? `Trade ${trade.trade_id}`
        return (
          <Link
            key={trade.trade_id}
            href={`/trades/${trade.trade_id}`}
            className="block rounded-md bg-surface-2 p-3 transition-colors hover:bg-secondary focus-ring"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{symbol}</p>
                <p className="text-xs text-muted-foreground">
                  {[trade.signal?.toUpperCase(), trade.status_label].filter(Boolean).join(' · ') || 'Trade'}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-primary">Open trade</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <PriceFact label="Entry trigger" value={trade.entry_trigger_price} />
              <PriceFact label="Entry price" value={trade.entry_price} />
              <PriceFact label="Market" value={market} />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">P&amp;L</p>
                {pnl == null ? (
                  <p className="text-sm text-muted-foreground">After the entry fills</p>
                ) : (
                  <p className={`font-mono text-sm font-semibold ${pnl < 0 ? 'text-loss' : 'text-gain'}`}>
                    {formatCurrency(pnl)}
                  </p>
                )}
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
