'use client'

import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/hooks/useAuth'
import * as adminOpsApi from '@/api/admin-ops'
import type { ExplainDayResult } from '@/api/admin-ops'

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-border bg-secondary/30 p-3 text-xs">
      {JSON.stringify(value, null, 2)}
    </pre>
  )
}

export default function ExplainDayPage() {
  const { hasHydrated, hasRole } = useAuth()
  const [symbol, setSymbol] = useState('')
  const [date, setDate] = useState('')
  const [logText, setLogText] = useState('')
  const [result, setResult] = useState<ExplainDayResult | null>(null)
  const [logs, setLogs] = useState<{ files: string[]; lines: string[] } | null>(null)

  const explain = useMutation({
    mutationFn: () => adminOpsApi.explainDay(symbol.trim(), date),
    onSuccess: setResult,
  })
  const search = useMutation({
    mutationFn: () => adminOpsApi.searchLogs(date, logText.trim() || symbol.trim()),
    onSuccess: setLogs,
  })

  if (!hasHydrated) return <PageShell title="Explain day" isLoading />
  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  return (
    <PageShell
      title="Explain day"
      description="Replay one SMA44 symbol on one date, then search that day's logs"
    >
      <form
        className="mb-4 grid gap-3 md:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault()
          explain.mutate()
        }}
      >
        <Input
          aria-label="Symbol"
          placeholder="Symbol"
          value={symbol}
          onChange={(event) => setSymbol(event.target.value)}
        />
        <Input
          aria-label="Date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <Button type="submit" disabled={explain.isPending || symbol.trim() === '' || date === ''}>
          Explain
        </Button>
      </form>
      {explain.isError && (
        <p className="mb-4 text-sm text-destructive">
          {explain.error instanceof Error ? explain.error.message : 'Could not explain that day.'}
        </p>
      )}
      {result && (
        <div className="space-y-4">
          {result.how_to_read && <p className="text-sm text-muted-foreground">{result.how_to_read}</p>}
          <div>
            <h2 className="mb-2 text-sm font-semibold">Expected</h2>
            <JsonBlock value={result.expected} />
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Live</h2>
            <JsonBlock value={result.live} />
          </div>
        </div>
      )}

      <form
        className="mt-8 grid gap-3 md:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault()
          search.mutate()
        }}
      >
        <Input
          aria-label="Log text"
          placeholder="Log search text"
          value={logText}
          onChange={(event) => setLogText(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={search.isPending || date === ''}>
          Search logs
        </Button>
      </form>
      {logs && (
        <div className="mt-4 space-y-2">
          <p className="text-xs text-muted-foreground">{logs.files.join(', ') || 'No matching files'}</p>
          <JsonBlock value={logs.lines} />
        </div>
      )}
    </PageShell>
  )
}
