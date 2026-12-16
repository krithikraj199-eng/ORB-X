import { useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  DEFAULT_PREFERENCES,
  PreferencesContext,
  type PreferencesContextValue,
  type UserPreferences,
} from '@/hooks/usePreferences'

const STORAGE_KEY = 'civic_atlas_preferences_v1'
const SESSION_ASSESSOR_KEY = 'civic_atlas_demo_assessor'

function readInitialPreferences(): UserPreferences {
  let base = { ...DEFAULT_PREFERENCES }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      base = { ...base, ...JSON.parse(saved) }
    }
    const sessionLabel = window.sessionStorage.getItem(SESSION_ASSESSOR_KEY)
    if (sessionLabel && sessionLabel.trim()) {
      base.assessorLabel = sessionLabel.trim()
    }
  } catch {
    // ignore storage errors cleanly
  }
  return base
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(readInitialPreferences)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
      if (preferences.assessorLabel.trim()) {
        window.sessionStorage.setItem(SESSION_ASSESSOR_KEY, preferences.assessorLabel.trim())
      }
    } catch {
      // ignore storage errors cleanly
    }
  }, [preferences])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      updatePreferences: (patch) =>
        setPreferences((prev) => ({ ...prev, ...patch })),
      resetPreferences: () => setPreferences(DEFAULT_PREFERENCES),
    }),
    [preferences]
  )

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}
