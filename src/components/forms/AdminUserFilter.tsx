'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import * as usersApi from '@/api/users'

interface AdminUserFilterProps {
  value: string
  onChange: (value: string) => void
  enabled: boolean
}

export function AdminUserFilter({ value, onChange, enabled }: AdminUserFilterProps) {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data } = useQuery({
    queryKey: ['users', 'filter', search],
    queryFn: () => usersApi.list(1, 50, search || undefined),
    enabled,
  })

  const users = data?.data ?? []
  const selectedMissing = value !== '' && !users.some((user) => String(user.id) === value)
  const total = data?.meta.total ?? users.length

  if (!enabled) return null

  return (
    <div className="space-y-1">
      <label htmlFor="admin-user-filter" className="text-xs text-muted-foreground">User</label>
      <Input
        id="admin-user-search"
        type="search"
        placeholder="Search name or email"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
      />
      <select
        id="admin-user-filter"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">All users</option>
        {selectedMissing && (
          <option value={value}>Selected user #{value}</option>
        )}
        {users.map((user) => (
          <option key={user.id} value={String(user.id)}>
            {user.name} · {user.email}
          </option>
        ))}
      </select>
      {total > users.length && (
        <p className="text-xs text-muted-foreground">
          Showing {users.length} of {total}. Search to find another user.
        </p>
      )}
    </div>
  )
}
