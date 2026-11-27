import Link from 'next/link'
import type { ActivityLog, ActivityLogOrder } from '@/types/api'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { formatCurrency, formatWhen } from '@/lib/utils'

function orderSummary(order: ActivityLogOrder): string {
  const parts = [
    order.order_stage_label,
    order.order_type_label,
    order.transaction_type_label,
    order.exit_reason_label,
    order.quantity != null ? `Qty ${order.quantity}` : null,
    order.price != null && order.price > 0 ? formatCurrency(order.price) : null,
    order.trigger_price != null && order.trigger_price > 0
      ? `trigger ${formatCurrency(order.trigger_price)}`
      : null,
  ]

  return parts.filter(Boolean).join(' · ')
}

export function ActivityList({
  logs,
  isLoading,
}: {
  logs: ActivityLog[] | undefined
  isLoading: boolean
}) {
  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading activity…</p>
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
  }

  return (
    <ol className="space-y-3">
      {logs.map((log) => (
        <li key={log.id} className="rounded-lg border border-border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {log.activity_label ?? log.activity ?? 'Activity'}
            </span>
            <time className="text-xs text-muted-foreground">{formatWhen(log.created_at)}</time>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{log.message || '—'}</p>
          {log.order && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Link href={`/orders/${log.order.id}`} className="font-medium text-primary hover:underline">
                {orderSummary(log.order)}
              </Link>
              {log.order.status_label && (
                <StatusBadge status={log.order.status_label.toLowerCase()} />
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
