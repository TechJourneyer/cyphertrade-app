'use client'

import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore, selectUser, selectToken, selectIsAuthed, selectHasHydrated } from '@/store/auth'
import { useTradingAccountStore } from '@/store/trading-account'
import { logout as apiLogout } from '@/api/auth'

export function useAuth() {
  const router  = useRouter()
  const queryClient = useQueryClient()
  const user    = useAuthStore(selectUser)
  const token   = useAuthStore(selectToken)
  const isAuthed = useAuthStore(selectIsAuthed)
  const hasHydrated = useAuthStore(selectHasHydrated)
  const storeLogout = useAuthStore((s) => s.logout)
  const setActiveAccountId = useTradingAccountStore((s) => s.setActiveAccountId)

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      // Ignore errors — clear session regardless
    } finally {
      storeLogout()
      setActiveAccountId(null)
      queryClient.clear()
      router.replace('/login')
    }
  }, [storeLogout, setActiveAccountId, queryClient, router])

  const hasRole = useCallback(
    (role: string) => user?.roles.includes(role) ?? false,
    [user],
  )

  const hasPermission = useCallback(
    (permission: string) => user?.permissions.includes(permission) ?? false,
    [user],
  )

  return {
    user,
    token,
    isAuthed,
    hasHydrated,
    logout,
    hasRole,
    hasPermission,
  }
}
