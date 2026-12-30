'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTradingAccountStore } from '@/store/trading-account'
import * as tradingAccountsApi from '@/api/trading-accounts'
import { useAuth } from '@/hooks/useAuth'
import type { TradingAccount } from '@/types/api'

export function useTradingAccount() {
  const { hasHydrated, user } = useAuth()
  const { activeAccountId, setActiveAccountId } = useTradingAccountStore()

  const { data: rawData, isLoading } = useQuery({
    queryKey: ['trading-accounts', 'all', user?.id],
    queryFn: () => tradingAccountsApi.list(1, 100),
    enabled: hasHydrated && user?.id != null,
    staleTime: 60_000,
  })

  // api.list() returns TradingAccountsListResponse = { data: TradingAccount[], meta }
  const accounts: TradingAccount[] = rawData?.data ?? []

  useEffect(() => {
    if (accounts.length === 0) return
    if (activeAccountId === 'all') return
    // Auto-select first account if persisted id no longer exists in the list
    const exists = accounts.some((a) => a.id === activeAccountId)
    if (!exists) {
      setActiveAccountId(accounts[0].id)
    }
  }, [accounts, activeAccountId, setActiveAccountId])

  const activeAccount =
    activeAccountId === 'all'
      ? null
      : accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? null

  return {
    accounts,
    activeAccount,
    activeAccountId: activeAccountId === 'all' ? null : activeAccount?.id ?? null,
    selectedScope: activeAccountId === 'all' ? 'all' : 'account',
    isAllAccounts: activeAccountId === 'all',
    setActiveAccountId,
    hasAccounts: accounts.length > 0,
    isLoading,
  }
}
