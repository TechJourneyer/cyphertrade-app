'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import * as cockpitApi from '@/api/cockpit'
import type { CockpitSetting, CockpitSettingsPayload } from '@/api/cockpit'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'

function draftFrom(payload: CockpitSettingsPayload): Record<string, string> {
  const next: Record<string, string> = {}
  for (const section of payload.sections) {
    for (const group of section.groups) {
      for (const setting of group.settings) {
        next[setting.key] = setting.value
      }
    }
  }
  return next
}

function formatValue(setting: CockpitSetting, value: string): string {
  const option = setting.options?.find((item) => item.value === value)
  if (option) {
    return option.label
  }
  if (!setting.unit) {
    return value
  }
  if (setting.unit === '%') {
    return `${value}%`
  }
  const unit = Number(value) === 1 && setting.unit.endsWith('s')
    ? setting.unit.slice(0, -1)
    : setting.unit
  return `${value} ${unit}`
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined
    const first = data?.errors ? Object.values(data.errors).flat()[0] : undefined
    return first || data?.message || 'Could not save settings.'
  }
  return 'Could not save settings.'
}

export default function CockpitPage() {
  const { hasHydrated, hasRole } = useAuth()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const isAdmin = hasRole('admin')
  const [draft, setDraft] = useState<Record<string, string> | null>(null)
  const [open, setOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [page, setPage] = useState(1)

  const settingsQuery = useQuery({
    queryKey: ['cockpit', 'settings'],
    queryFn: cockpitApi.getSettings,
    enabled: hasHydrated && isAdmin,
    refetchOnWindowFocus: false,
  })

  const logsQuery = useQuery({
    queryKey: ['cockpit', 'logs', page],
    queryFn: () => cockpitApi.listLogs(page),
    enabled: hasHydrated && isAdmin,
  })

  useEffect(() => {
    if (settingsQuery.data && draft === null) {
      setDraft(draftFrom(settingsQuery.data))
    }
  }, [settingsQuery.data, draft])

  const settings = useMemo(
    () => settingsQuery.data?.sections.flatMap((section) => section.groups.flatMap((group) => group.settings)) ?? [],
    [settingsQuery.data],
  )

  const saved = useMemo(() => {
    const values: Record<string, string> = {}
    for (const setting of settings) {
      values[setting.key] = setting.value
    }
    return values
  }, [settings])

  const pending = useMemo(() => {
    if (!draft) {
      return []
    }
    return settings.filter((setting) => draft[setting.key] !== undefined && draft[setting.key] !== setting.value)
  }, [draft, settings])

  const save = useMutation({
    mutationFn: () => cockpitApi.saveSettings({
      comment: comment.trim() === '' ? undefined : comment.trim(),
      changes: pending.map((setting) => ({ key: setting.key, value: draft?.[setting.key] ?? setting.value })),
    }),
    onSuccess: (payload) => {
      queryClient.setQueryData(['cockpit', 'settings'], payload)
      setDraft(draftFrom(payload))
      setComment('')
      setOpen(false)
      setPage(1)
      toast({ title: 'Settings saved' })
      void queryClient.invalidateQueries({ queryKey: ['cockpit', 'logs'] })
    },
    onError: (error) => {
      toast({ title: 'Could not save', description: errorMessage(error), variant: 'destructive' })
    },
  })

  if (!hasHydrated || (isAdmin && settingsQuery.isLoading)) {
    return <PageShell title="Cockpit" isLoading />
  }

  if (!isAdmin) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    )
  }

  if (settingsQuery.isError || !settingsQuery.data || !draft) {
    return (
      <PageShell title="Cockpit" description="App-wide cleanup and SMA 44 settings.">
        <p className="text-sm text-destructive">Could not load cockpit settings.</p>
      </PageShell>
    )
  }

  return (
    <PageShell
      title="Cockpit"
      description="App-wide cleanup and SMA 44 settings. Bot capital stays on the bot page. Changes apply on the next run."
      actions={
        <Button disabled={pending.length === 0 || save.isPending} onClick={() => setOpen(true)}>
          Save
        </Button>
      }
    >
      <div className="mx-auto max-w-3xl space-y-8">
        {settingsQuery.data.sections.map((section) => (
          <section key={section.id} className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{section.title}</h2>
            {section.groups.map((group) => (
              <div key={group.id} className="rounded-lg border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                  <h3 className="text-sm font-medium">{group.title}</h3>
                </div>
                <div className="px-5">
                  {group.settings.map((setting) => {
                    const value = draft[setting.key] ?? setting.value
                    const differsFromDefault = value !== setting.default
                    return (
                      <div key={setting.key} className="grid gap-3 border-b border-border py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <label htmlFor={setting.key} className="text-sm font-medium">{setting.label}</label>
                            {differsFromDefault && <Badge variant="muted">Modified</Badge>}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{setting.description}</p>
                          <p className="mt-1 text-xs text-muted-foreground">Default: {formatValue(setting, setting.default)}</p>
                        </div>
                        <div className="space-y-1">
                          {setting.type === 'enum' ? (
                            <select
                              id={setting.key}
                              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                              value={value}
                              onChange={(event) => setDraft((current) => ({ ...(current ?? {}), [setting.key]: event.target.value }))}
                            >
                              {setting.options?.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              id={setting.key}
                              type="number"
                              min={setting.min ?? undefined}
                              max={setting.max ?? undefined}
                              step={setting.type === 'decimal' ? '0.01' : '1'}
                              value={value}
                              onChange={(event) => setDraft((current) => ({ ...(current ?? {}), [setting.key]: event.target.value }))}
                            />
                          )}
                          {differsFromDefault && (
                            <button
                              type="button"
                              className="text-xs text-primary"
                              onClick={() => setDraft((current) => ({ ...(current ?? {}), [setting.key]: setting.default }))}
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </section>
        ))}

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent changes</h2>
          {logsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading history…</p>
          ) : !logsQuery.data?.data.length ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No setting changes yet.
            </p>
          ) : (
            <div className="space-y-3">
              {logsQuery.data.data.map((batch) => (
                <article key={batch.batch_id} className="rounded-lg border border-border bg-card px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{batch.user_name || 'Unknown'}</p>
                    <p className="text-xs text-muted-foreground">
                      {batch.created_at ? new Date(batch.created_at).toLocaleString() : ''}
                    </p>
                  </div>
                  {batch.comment && <p className="mt-1 text-sm text-muted-foreground">{batch.comment}</p>}
                  <ul className="mt-3 space-y-1 text-sm">
                    {batch.changes.map((change) => (
                      <li key={`${batch.batch_id}-${change.key}`}>
                        <span className="font-medium">{change.label}</span>
                        <span className="text-muted-foreground"> {change.old_value} → {change.new_value}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
              {(logsQuery.data.meta.last_page ?? 1) > 1 && (
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                    Newer
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= (logsQuery.data.meta.last_page ?? 1)} onClick={() => setPage((current) => current + 1)}>
                    Older
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="cockpit-save-title">
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-lg">
            <h2 id="cockpit-save-title" className="text-base font-semibold">Save changes</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {pending.map((setting) => (
                <li key={setting.key}>
                  <span className="font-medium">{setting.label}</span>
                  <span className="text-muted-foreground"> {formatValue(setting, saved[setting.key] ?? setting.value)} → {formatValue(setting, draft[setting.key] ?? setting.value)}</span>
                </li>
              ))}
            </ul>
            <label htmlFor="cockpit-comment" className="mt-4 block text-sm font-medium">Comment</label>
            <textarea
              id="cockpit-comment"
              value={comment}
              maxLength={500}
              rows={3}
              placeholder="Why are you changing this? (optional)"
              className="mt-1.5 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              onChange={(event) => setComment(event.target.value)}
            />
            {save.isError && <p className="mt-2 text-sm text-destructive">{errorMessage(save.error)}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Cancel</Button>
              <Button loading={save.isPending} disabled={pending.length === 0} onClick={() => save.mutate()}>Save</Button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
