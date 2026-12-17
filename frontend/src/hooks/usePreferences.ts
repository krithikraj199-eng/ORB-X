import { createContext, useContext } from 'react'

import {
  DEFAULT_THEME_STATE,
  THEME_PRESETS,
  resolveEffectiveDark,
  type ThemePreferenceState,
} from '@/lib/themes'

export interface UserPreferences {
  assessorLabel: string
  defaultSidebarCollapsed: boolean
  compactDensity: boolean
  reduceMotion: boolean
  highContrastMarkers: boolean
  theme: ThemePreferenceState
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  assessorLabel: 'Municipal Assessor',
  defaultSidebarCollapsed: false,
  compactDensity: false,
  reduceMotion: false,
  highContrastMarkers: false,
  theme: DEFAULT_THEME_STATE,
}

export const PREFS_STORAGE_KEY = 'civic_atlas_preferences_v1'
export const SESSION_ASSESSOR_KEY = 'civic_atlas_demo_assessor'

export function readInitialPreferences(): UserPreferences {
  const base: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    theme: {
      ...DEFAULT_THEME_STATE,
      customColors: { ...DEFAULT_THEME_STATE.customColors },
    },
  }
  try {
    const saved = window.localStorage.getItem(PREFS_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<UserPreferences>
      const mergedTheme: ThemePreferenceState = {
        ...DEFAULT_THEME_STATE,
        ...(parsed.theme ?? {}),
        customColors: {
          ...DEFAULT_THEME_STATE.customColors,
          ...(parsed.theme?.customColors ?? {}),
        },
      }
      if (!(mergedTheme.presetId in THEME_PRESETS)) {
        mergedTheme.presetId = 'obsidian-copper'
      }
      Object.assign(base, parsed, { theme: mergedTheme })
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

export interface PreferencesContextValue {
  preferences: UserPreferences
  effectiveDark: boolean
  updatePreferences: (patch: Partial<UserPreferences>) => void
  updateTheme: (patch: Partial<ThemePreferenceState>) => void
  resetPreferences: () => void
  resetTheme: () => void
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) {
    return {
      preferences: DEFAULT_PREFERENCES,
      effectiveDark: resolveEffectiveDark(DEFAULT_THEME_STATE.mode),
      updatePreferences: () => undefined,
      updateTheme: () => undefined,
      resetPreferences: () => undefined,
      resetTheme: () => undefined,
    }
  }
  return ctx
}
