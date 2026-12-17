import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { AuthContext } from '@/hooks/useAuth'
import type { AuthenticatedUser } from '@/types/property'

async function loadApiModule() {
  return import('@/services/api')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [justLoggedOut, setJustLoggedOut] = useState(false)

  const bindUnauthorizedHandler = useCallback(async () => {
    const api = await loadApiModule()
    api.setUnauthorizedHandler(() => {
      setUser(null)
      api.setInMemoryCsrfToken(null)
      setSessionExpired(true)
    })
  }, [])

  const refreshSession = useCallback(async (): Promise<AuthenticatedUser | null> => {
    const hasSessionHint =
      typeof document !== 'undefined' &&
      /(?:^|;\s*)civic_atlas_csrf=/.test(document.cookie)
    if (!hasSessionHint) {
      setUser(null)
      setLoading(false)
      return null
    }
    const api = await loadApiModule()
    await bindUnauthorizedHandler()
    try {
      const me = await api.fetchCurrentUser()
      setUser(me)
      api.setInMemoryCsrfToken(me.csrf_token)
      setSessionExpired(false)
      return me
    } catch {
      setUser(null)
      api.setInMemoryCsrfToken(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [bindUnauthorizedHandler])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void refreshSession()
    })
    return () => {
      active = false
    }
  }, [refreshSession])

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthenticatedUser> => {
      const api = await loadApiModule()
      await bindUnauthorizedHandler()
      const loggedIn = await api.loginStaff(identifier, password)
      setUser(loggedIn)
      setSessionExpired(false)
      setJustLoggedOut(false)
      return loggedIn
    },
    [bindUnauthorizedHandler]
  )

  const logout = useCallback(async () => {
    const api = await loadApiModule()
    try {
      await api.logoutStaff()
    } finally {
      setUser(null)
      api.setInMemoryCsrfToken(null)
      setSessionExpired(false)
      setJustLoggedOut(true)
    }
  }, [])

  const clearExpiredFlag = useCallback(() => {
    setSessionExpired(false)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionExpired,
      justLoggedOut,
      login,
      logout,
      refreshSession,
      clearExpiredFlag,
    }),
    [clearExpiredFlag, justLoggedOut, loading, login, logout, refreshSession, sessionExpired, user]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
