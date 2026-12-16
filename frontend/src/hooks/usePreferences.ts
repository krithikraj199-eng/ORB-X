import { createContext, useContext } from 'react'

export interface UserPreferences {
  assessorLabel: string
  defaultSidebarCollapsed: boolean
  compactDensity: boolean
  reduceMotion: boolean
  highContrastMarkers: boolean
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  assessorLabel: 'Municipal Assessor',
  defaultSidebarCollapsed: false,
  compactDensity: false,
  reduceMotion: false,
  highContrastMarkers: false,
}

export interface PreferencesContextValue {
  preferences: UserPreferences
  updatePreferences: (patch: Partial<UserPreferences>) => void
  resetPreferences: () => void
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) {
    return {
      preferences: DEFAULT_PREFERENCES,
      updatePreferences: () => undefined,
      resetPreferences: () => undefined,
    }
  }
  return ctx
}
