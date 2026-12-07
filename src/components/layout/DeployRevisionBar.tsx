'use client'

import { useEffect, useState } from 'react'
import { getDeployRevision, type DeployRevision } from '@/api/deploy'

function formatWhen(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const clock = date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${clock} IST`
}

function line(label: string, revision: DeployRevision | null, failed: boolean): string {
  if (failed) return `${label} · revision unavailable`
  if (!revision) return `${label} · …`
  if (!revision.commit) return `${label} · revision unknown`
  const deployed = formatWhen(revision.built_at)
  const committed = formatWhen(revision.committed_at)
  const when = deployed ? `deployed ${deployed}` : committed ? committed : 'time unknown'
  return `${label} · ${revision.branch} · ${revision.commit} · ${when}`
}

export function DeployRevisionBar() {
  const [api, setApi] = useState<DeployRevision | null>(null)
  const [web, setWeb] = useState<DeployRevision | null>(null)
  const [apiFailed, setApiFailed] = useState(false)
  const [webFailed, setWebFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    getDeployRevision()
      .then((revision) => {
        if (!cancelled) setApi(revision)
      })
      .catch(() => {
        if (!cancelled) setApiFailed(true)
      })
    fetch('/api/revision')
      .then((response) => {
        if (!response.ok) throw new Error('revision failed')
        return response.json() as Promise<{ data: DeployRevision }>
      })
      .then((body) => {
        if (!cancelled) setWeb(body.data)
      })
      .catch(() => {
        if (!cancelled) setWebFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const apiTitle = api?.committed_at ? `API commit ${api.committed_at}` : undefined
  const webTitle = web?.committed_at ? `Web commit ${web.committed_at}` : undefined

  return (
    <footer className="shrink-0 border-t border-border bg-card px-3 py-1.5 text-[11px] leading-4 text-muted-foreground sm:px-4">
      <p className="truncate" title={apiTitle}>{line('API', api, apiFailed)}</p>
      <p className="truncate" title={webTitle}>{line('Web', web, webFailed)}</p>
    </footer>
  )
}
