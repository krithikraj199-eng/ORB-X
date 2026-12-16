import { createContext, useContext } from 'react'

import type { AuthenticatedUser } from '@/types/property'

export interface AuthContextValue {
  user: AuthenticatedUser | null
  loading: boolean
  sessionExpired: boolean
  justLoggedOut: boolean
  login: (identifier: string, password: string) => Promise<AuthenticatedUser>
  logout: () => Promise<void>
  refreshSession: () => Promise<AuthenticatedUser | null>
  clearExpiredFlag: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return ctx
}
