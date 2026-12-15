'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/utils'
import * as tradingAccountsApi from '@/api/trading-accounts'
import type { BrokerAppUrls, TradingAccountFundSnapshot } from '@/types/api'

function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <div className="flex min-w-0 gap-2">
        <Input readOnly value={value} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1500)
            })
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </div>
  )
}

export function BrokerAppUrlsPanel({ urls }: { urls?: BrokerAppUrls | null }) {
  if (!urls) return null

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <div>
        <p className="text-sm font-medium text-foreground">Upstox app URLs</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Paste these into the Upstox app for this account. The redirect URL is the one used when you connect the terminal.
          Upstox can call the postback and notifier addresses. Those calls are accepted and are not applied to orders or the saved token yet.
        </p>
      </div>
      <CopyField label="Redirect URL" value={urls.redirect_url} />
      <CopyField label="Postback URL" value={urls.postback_url} />
      <CopyField label="Notifier Webhook Endpoint" value={urls.notifier_webhook_url} />
    </div>
  )
}

function fundsMessage(fund: TradingAccountFundSnapshot): string | null {
  if (fund.error === 'terminal off') return 'Funds were not checked because the terminal is off.'
  if (fund.error) return 'Funds check failed.'
  return null
}

function checkedLabel(value: string | null): string {
  if (!value) return 'Not checked yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not checked yet'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AccountFundsCheck({
  accountId,
  appName,
  fund,
}: {
  accountId: number
  appName: string
  fund?: TradingAccountFundSnapshot | null
}) {
  const queryClient = useQueryClient()
  const [snapshot, setSnapshot] = useState<TradingAccountFundSnapshot | null>(fund ?? null)

  const mutation = useMutation({
    mutationFn: () => tradingAccountsApi.checkFunds(accountId),
    onSuccess: (row) => {
      setSnapshot(row)
      queryClient.invalidateQueries({ queryKey: ['trading-accounts', 'detail', accountId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  if (appName !== 'upstox') return null

  const shown = mutation.data ?? snapshot
  const problem = shown ? fundsMessage(shown) : null

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">Available funds</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Checks the broker once and stores the same snapshot the morning job uses.
            {shown?.checked_at ? ` Last checked ${checkedLabel(shown.checked_at)}.` : ''}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1.5"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? <Loader2 size={13} className="animate-spin" /> : null}
          Check available funds
        </Button>
      </div>

      {shown && !problem && (
        <dl className="grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Available</dt>
            <dd className="text-sm font-medium text-foreground">{formatCurrency(shown.available)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Still needed</dt>
            <dd className="text-sm font-medium text-foreground">{formatCurrency(shown.still_needed)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Shortfall</dt>
            <dd className="text-sm font-medium text-foreground">{formatCurrency(shown.shortfall)}</dd>
          </div>
        </dl>
      )}

      {problem && <p className="text-xs text-muted-foreground">{problem}</p>}

      {mutation.isError && (
        <p className="text-xs text-destructive">
          {apiErrorMessage(mutation.error, 'Funds check failed')}
        </p>
      )}
    </div>
  )
}
