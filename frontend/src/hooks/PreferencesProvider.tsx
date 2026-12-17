import { useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  DEFAULT_PREFERENCES,
  PREFS_STORAGE_KEY,
  PreferencesContext,
  SESSION_ASSESSOR_KEY,
  readInitialPreferences,
  type PreferencesContextValue,
  type UserPreferences,
} from '@/hooks/usePreferences'
import {
  DEFAULT_THEME_STATE,
  applyThemeToDocument,
  resolveEffectiveDark,
} from '@/lib/themes'

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(readInitialPreferences)
  const [systemDarkTick, setSystemDarkTick] = useState(0)

  useEffect(() => {
    applyThemeToDocument(preferences.theme)
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences))
      if (preferences.assessorLabel.trim()) {
        window.sessionStorage.setItem(SESSION_ASSESSOR_KEY, preferences.assessorLabel.trim())
      }
    } catch {
      // ignore storage errors cleanly
    }
  }, [preferences, systemDarkTick])

  useEffect(() => {
    if (preferences.theme.mode !== 'system' || typeof window.matchMedia !== 'function') {
      return
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDarkTick((t) => t + 1)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [preferences.theme.mode])

  const effectiveDark = useMemo(() => {
    void systemDarkTick
    return resolveEffectiveDark(preferences.theme.mode)
  }, [preferences.theme.mode, systemDarkTick])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      effectiveDark,
      updatePreferences: (patch) =>
        setPreferences((prev) => ({ ...prev, ...patch })),
      updateTheme: (patch) =>
        setPreferences((prev) => ({
          ...prev,
          theme: {
            ...prev.theme,
            ...patch,
            customColors: {
              ...prev.theme.customColors,
              ...(patch.customColors ?? {}),
            },
          },
        })),
      resetPreferences: () =>
        setPreferences({
          ...DEFAULT_PREFERENCES,
          theme: {
            ...DEFAULT_THEME_STATE,
            customColors: { ...DEFAULT_THEME_STATE.customColors },
          },
        }),
      resetTheme: () =>
        setPreferences((prev) => ({
          ...prev,
          theme: {
            ...DEFAULT_THEME_STATE,
            customColors: { ...DEFAULT_THEME_STATE.customColors },
          },
        })),
    }),
    [preferences, effectiveDark]
  )

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}
