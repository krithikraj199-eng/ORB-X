/**
 * Centralized CIVIC ATLAS design token engine, presets, WCAG contrast analyzer,
 * and CSP-safe theme import/export validation.
 */

export type ThemePresetId =
  | 'obsidian-copper'
  | 'electric-violet'
  | 'midnight-emerald'
  | 'urban-blue'
  | 'forest-ivory'
  | 'midnight-cyan'

export type AppearanceMode = 'light' | 'dark' | 'system'

export interface CustomThemeColors {
  primary: string
  secondary: string
  accent: string
  highlight: string
}

export interface ThemePresetDefinition {
  id: ThemePresetId
  name: string
  subtitle: string
  isDefault?: boolean
  colors: {
    primary: string
    secondary: string
    accent: string
    neutral: string
    porcelainBg: string
    highlight: string
    heroBg: string
    heroBgEnd: string
    darkBg: string
    darkSurface: string
    darkElevated: string
    darkText: string
    darkMuted: string
  }
}

export interface ThemePreferenceState {
  presetId: ThemePresetId
  mode: AppearanceMode
  useCustomColors: boolean
  customColors: CustomThemeColors
}

export interface ContrastFinding {
  id: string
  label: string
  ratio: number
  required: number
  passes: boolean
  foreground: string
  background: string
  recommendation: string
  suggestedHex?: string
}

export interface ExportedThemePayload {
  schema: 'civic-atlas-theme-v1'
  exportedAt: string
  presetId: ThemePresetId
  mode: AppearanceMode
  useCustomColors: boolean
  customColors: CustomThemeColors
}

export const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  'obsidian-copper': {
    id: 'obsidian-copper',
    name: 'Obsidian & Copper',
    subtitle: 'Architectural charcoal, metallic copper & porcelain stone',
    isDefault: true,
    colors: {
      primary: '#18181B',
      secondary: '#27272A',
      accent: '#B87333',
      neutral: '#D6D3D1',
      porcelainBg: '#F5F5F4',
      highlight: '#E7B98D',
      heroBg: '#18181B',
      heroBgEnd: '#09090B',
      darkBg: '#09090B',
      darkSurface: '#27272A',
      darkElevated: '#323236',
      darkText: '#FAFAF9',
      darkMuted: '#A1A1AA',
    },
  },
  'electric-violet': {
    id: 'electric-violet',
    name: 'Electric Violet',
    subtitle: 'Original creative violet, hyper indigo & solar orange',
    colors: {
      primary: '#6200EE',
      secondary: '#5145F5',
      accent: '#FF783E',
      neutral: '#E4E2F0',
      porcelainBg: '#F4F5FA',
      highlight: '#DDD6FE',
      heroBg: '#6200EE',
      heroBgEnd: '#4600B5',
      darkBg: '#0E0A1F',
      darkSurface: '#1B1438',
      darkElevated: '#261D4C',
      darkText: '#FAFAF9',
      darkMuted: '#B8B2D1',
    },
  },
  'midnight-emerald': {
    id: 'midnight-emerald',
    name: 'Midnight Emerald',
    subtitle: 'Deep slate obsidian paired with precision emerald jade',
    colors: {
      primary: '#0F172A',
      secondary: '#1E293B',
      accent: '#059669',
      neutral: '#CBD5E1',
      porcelainBg: '#F8FAFC',
      highlight: '#6EE7B7',
      heroBg: '#0F172A',
      heroBgEnd: '#020617',
      darkBg: '#020617',
      darkSurface: '#0F172A',
      darkElevated: '#1E293B',
      darkText: '#F8FAFC',
      darkMuted: '#94A3B8',
    },
  },
  'urban-blue': {
    id: 'urban-blue',
    name: 'Urban Blue',
    subtitle: 'Technical slate & cobalt civic planning accent',
    colors: {
      primary: '#1E293B',
      secondary: '#0F172A',
      accent: '#2563EB',
      neutral: '#CBD5E1',
      porcelainBg: '#F8FAFC',
      highlight: '#93C5FD',
      heroBg: '#0F172A',
      heroBgEnd: '#172554',
      darkBg: '#090D16',
      darkSurface: '#161F30',
      darkElevated: '#212E47',
      darkText: '#F8FAFC',
      darkMuted: '#94A3B8',
    },
  },
  'forest-ivory': {
    id: 'forest-ivory',
    name: 'Forest & Ivory',
    subtitle: 'Botanical pine ink, warm ivory & brushed brass highlights',
    colors: {
      primary: '#14281D',
      secondary: '#1B3B2B',
      accent: '#2D6A4F',
      neutral: '#D6D3C9',
      porcelainBg: '#F7F6F2',
      highlight: '#B7E4C7',
      heroBg: '#14281D',
      heroBgEnd: '#0B1911',
      darkBg: '#08120C',
      darkSurface: '#13261B',
      darkElevated: '#1C3627',
      darkText: '#F7F6F2',
      darkMuted: '#9EB3A6',
    },
  },
  'midnight-cyan': {
    id: 'midnight-cyan',
    name: 'Midnight Cyan',
    subtitle: 'Dark telemetry graphite with crisp cartographic cyan',
    colors: {
      primary: '#09141A',
      secondary: '#11222C',
      accent: '#0891B2',
      neutral: '#CBD5E1',
      porcelainBg: '#F5F8FA',
      highlight: '#67E8F9',
      heroBg: '#09141A',
      heroBgEnd: '#040A0E',
      darkBg: '#04090C',
      darkSurface: '#0F1E27',
      darkElevated: '#182D3A',
      darkText: '#F1F5F9',
      darkMuted: '#94A3B8',
    },
  },
}

export const THEME_PRESET_LIST: ThemePresetDefinition[] = [
  THEME_PRESETS['obsidian-copper'],
  THEME_PRESETS['electric-violet'],
  THEME_PRESETS['midnight-emerald'],
  THEME_PRESETS['urban-blue'],
  THEME_PRESETS['forest-ivory'],
  THEME_PRESETS['midnight-cyan'],
]

export const DEFAULT_THEME_STATE: ThemePreferenceState = {
  presetId: 'obsidian-copper',
  mode: 'light',
  useCustomColors: false,
  customColors: {
    primary: THEME_PRESETS['obsidian-copper'].colors.primary,
    secondary: THEME_PRESETS['obsidian-copper'].colors.secondary,
    accent: THEME_PRESETS['obsidian-copper'].colors.accent,
    highlight: THEME_PRESETS['obsidian-copper'].colors.highlight,
  },
}

export function normalizeHex(raw: string, fallback = '#18181B'): string {
  const trimmed = raw.trim()
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : fallback
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).slice(1)
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase()
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA)
  const [r2, g2, b2] = hexToRgb(hexB)
  const t = Math.max(0, Math.min(1, weightB))
  return rgbToHex(r1 * (1 - t) + r2 * t, g1 * (1 - t) + g2 * t, b1 * (1 - t) + b2 * t)
}

export function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((v) => {
    const srgb = v / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

export function pickReadableForeground(bgHex: string, lightFg = '#FAFAF9', darkFg = '#18181B'): string {
  return contrastRatio(lightFg, bgHex) >= contrastRatio(darkFg, bgHex) ? lightFg : darkFg
}

/**
 * Derive an accessible ink color against `surfaceHex` by darkening on light backgrounds
 * or lightening on dark backgrounds until contrast reaches targetRatio (default 4.6:1 AA).
 */
export function ensureAccessibleInk(colorHex: string, surfaceHex: string, targetRatio = 4.6): string {
  let candidate = normalizeHex(colorHex)
  if (contrastRatio(candidate, surfaceHex) >= targetRatio) {
    return candidate
  }
  const surfaceIsDark = relativeLuminance(surfaceHex) < 0.25
  const targetMix = surfaceIsDark ? '#FAFAF9' : '#09090B'
  for (let step = 1; step <= 20; step += 1) {
    candidate = mixHex(colorHex, targetMix, step / 20)
    if (contrastRatio(candidate, surfaceHex) >= targetRatio) {
      return candidate
    }
  }
  return surfaceIsDark ? '#FAFAF9' : '#18181B'
}

export function auditCustomThemeContrast(colors: CustomThemeColors, isDarkMode: boolean): ContrastFinding[] {
  const pageBg = isDarkMode ? '#09090B' : '#F5F5F4'
  const cardBg = isDarkMode ? '#27272A' : '#FFFFFF'
  const accentBtnFg = pickReadableForeground(colors.accent, '#FFFFFF', '#18181B')
  const accentInkRatio = contrastRatio(colors.accent, cardBg)
  const btnRatio = contrastRatio(accentBtnFg, colors.accent)
  const primaryOnCard = isDarkMode
    ? contrastRatio('#FAFAF9', colors.primary)
    : contrastRatio(colors.primary, pageBg)
  const highlightOnHero = contrastRatio(colors.highlight, colors.primary)

  const suggestedAccentOnSurface = ensureAccessibleInk(colors.accent, cardBg, 4.6)
  const suggestedHighlight = ensureAccessibleInk(colors.highlight, colors.primary, 4.6)

  return [
    {
      id: 'accent-button',
      label: 'Accent Button Label Contrast',
      ratio: Number(btnRatio.toFixed(2)),
      required: 4.5,
      passes: btnRatio >= 4.5,
      foreground: accentBtnFg,
      background: colors.accent,
      recommendation:
        btnRatio >= 4.5
          ? `Accessible (${accentBtnFg} on ${colors.accent})`
          : 'Switch to darker copper/stone or auto-contrast ink for WCAG AA button labels.',
      suggestedHex: ensureAccessibleInk(colors.accent, accentBtnFg === '#FFFFFF' ? '#FFFFFF' : '#18181B', 4.6),
    },
    {
      id: 'accent-small-text',
      label: 'Accent Color Used as Small Text on Card',
      ratio: Number(accentInkRatio.toFixed(2)),
      required: 4.5,
      passes: accentInkRatio >= 4.5,
      foreground: colors.accent,
      background: cardBg,
      recommendation:
        accentInkRatio >= 4.5
          ? 'Safe for body labels on cards.'
          : `Too bright/low-contrast (${accentInkRatio.toFixed(2)}:1); runtime automatically uses ${suggestedAccentOnSurface} for small text.`,
      suggestedHex: suggestedAccentOnSurface,
    },
    {
      id: 'hero-highlight',
      label: 'Highlight Text on Hero / Primary Surface',
      ratio: Number(highlightOnHero.toFixed(2)),
      required: 4.5,
      passes: highlightOnHero >= 4.5,
      foreground: colors.highlight,
      background: colors.primary,
      recommendation:
        highlightOnHero >= 4.5
          ? 'Headline highlight passes WCAG AA on hero.'
          : `Insufficient contrast on hero; try ${suggestedHighlight} for crisp display contrast.`,
      suggestedHex: suggestedHighlight,
    },
    {
      id: 'primary-surface',
      label: isDarkMode ? 'Light Text on Custom Primary Shell' : 'Primary Ink on Page Surface',
      ratio: Number(primaryOnCard.toFixed(2)),
      required: 4.5,
      passes: primaryOnCard >= 4.5,
      foreground: isDarkMode ? '#FAFAF9' : colors.primary,
      background: isDarkMode ? colors.primary : pageBg,
      recommendation:
        primaryOnCard >= 4.5
          ? 'Strong primary structural contrast.'
          : `Use a deeper charcoal/slate primary (${ensureAccessibleInk(colors.primary, pageBg, 4.6)}) for sharp structural contrast.`,
      suggestedHex: ensureAccessibleInk(colors.primary, isDarkMode ? '#FAFAF9' : pageBg, 4.6),
    },
  ]
}

export function resolveEffectiveDark(mode: AppearanceMode): boolean {
  if (mode === 'dark') return true
  if (mode === 'light') return false
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  return false
}

export function applyThemeToDocument(theme: ThemePreferenceState): boolean {
  const preset = THEME_PRESETS[theme.presetId] ?? THEME_PRESETS['obsidian-copper']
  const isDark = resolveEffectiveDark(theme.mode)
  const c = preset.colors

  const primary = theme.useCustomColors ? normalizeHex(theme.customColors.primary, c.primary) : c.primary
  const secondary = theme.useCustomColors ? normalizeHex(theme.customColors.secondary, c.secondary) : c.secondary
  const accent = theme.useCustomColors ? normalizeHex(theme.customColors.accent, c.accent) : c.accent
  const highlight = theme.useCustomColors ? normalizeHex(theme.customColors.highlight, c.highlight) : c.highlight

  const heroBg = theme.useCustomColors ? primary : c.heroBg
  const heroBgEnd = theme.useCustomColors ? mixHex(primary, '#09090B', 0.35) : c.heroBgEnd
  const sidebarBg = theme.useCustomColors ? secondary : c.secondary
  const sidebarFg = pickReadableForeground(sidebarBg, '#FAFAF9', '#18181B')
  const heroFg = pickReadableForeground(heroBg, '#FAFAF9', '#18181B')

  const pageBg = isDark ? c.darkBg : c.porcelainBg
  const cardBg = isDark ? c.darkSurface : '#FFFFFF'
  const elevatedBg = isDark ? c.darkElevated : mixHex(c.porcelainBg, '#FFFFFF', 0.45)
  const mutedBg = isDark ? c.darkElevated : mixHex(c.porcelainBg, c.neutral, 0.35)
  const inkPrimary = isDark ? c.darkText : '#18181B'
  const inkMuted = isDark ? c.darkMuted : '#52525B'
  const borderColor = isDark ? c.darkElevated : c.neutral

  const accentButtonFg = pickReadableForeground(accent, '#FFFFFF', '#18181B')
  const accentInk = ensureAccessibleInk(accent, cardBg, 4.6)
  const primaryActionBg = isDark ? accent : primary
  const primaryActionFg = pickReadableForeground(primaryActionBg, '#FFFFFF', '#18181B')
  const heroHighlightInk = ensureAccessibleInk(highlight, heroBg, 4.5)
  const heroSubtext = pickReadableForeground(heroBg, '#D6D3D1', '#3F3F46')

  // Chart palette balanced for both light Porcelain & dark Obsidian surfaces
  const chart1 = isDark ? highlight : primary
  const chart2 = accent
  const chart3 = isDark ? '#A1A1AA' : ensureAccessibleInk(accent, cardBg, 5.2)
  const chart4 = isDark ? '#52525B' : '#A8A29E'

  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  root.setAttribute('data-theme', preset.id)
  root.setAttribute('data-color-scheme', isDark ? 'dark' : 'light')

  const vars: Record<string, string> = {
    '--ca-brand-primary': primary,
    '--ca-brand-secondary': secondary,
    '--ca-brand-accent': accent,
    '--ca-brand-accent-fg': accentButtonFg,
    '--ca-brand-accent-ink': accentInk,
    '--ca-brand-accent-soft': isDark ? hexToRgba(accent, 0.22) : hexToRgba(highlight, 0.34),
    '--ca-brand-highlight': highlight,
    '--ca-brand-neutral': c.neutral,
    '--ca-hero-bg': heroBg,
    '--ca-hero-bg-end': heroBgEnd,
    '--ca-hero-fg': heroFg,
    '--ca-hero-muted': heroSubtext,
    '--ca-hero-highlight': heroHighlightInk,
    '--ca-grid-line': hexToRgba(highlight, 0.14),
    '--ca-sidebar-bg': sidebarBg,
    '--ca-sidebar-fg': sidebarFg,
    '--ca-sidebar-muted': pickReadableForeground(sidebarBg, '#D6D3D1', '#3F3F46'),
    '--ca-sidebar-active': sidebarFg === '#FAFAF9' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 24, 27, 0.12)',
    '--ca-sidebar-border': sidebarFg === '#FAFAF9' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(24, 24, 27, 0.16)',
    '--ca-sidebar-accent': accent,
    '--ca-chart-1': chart1,
    '--ca-chart-2': chart2,
    '--ca-chart-3': chart3,
    '--ca-chart-4': chart4,

    // Sync standard shadcn & @theme tokens cleanly
    '--background': pageBg,
    '--foreground': inkPrimary,
    '--card': cardBg,
    '--card-foreground': inkPrimary,
    '--popover': cardBg,
    '--popover-foreground': inkPrimary,
    '--primary': primaryActionBg,
    '--primary-foreground': primaryActionFg,
    '--secondary': elevatedBg,
    '--secondary-foreground': inkPrimary,
    '--muted': mutedBg,
    '--muted-foreground': inkMuted,
    '--accent': isDark ? hexToRgba(accent, 0.18) : hexToRgba(highlight, 0.3),
    '--accent-foreground': inkPrimary,
    '--border': borderColor,
    '--input': borderColor,
    '--ring': accent,
    '--sidebar': sidebarBg,
    '--sidebar-foreground': sidebarFg,
    '--sidebar-primary': accent,
    '--sidebar-primary-foreground': accentButtonFg,
    '--sidebar-accent': sidebarFg === '#FAFAF9' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 24, 27, 0.1)',
    '--sidebar-accent-foreground': sidebarFg,
    '--sidebar-border': sidebarFg === '#FAFAF9' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(24, 24, 27, 0.14)',
    '--sidebar-ring': highlight,
  }

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value)
  }

  return isDark
}

export function buildThemeExportPayload(theme: ThemePreferenceState): ExportedThemePayload {
  return {
    schema: 'civic-atlas-theme-v1',
    exportedAt: new Date().toISOString(),
    presetId: theme.presetId,
    mode: theme.mode,
    useCustomColors: theme.useCustomColors,
    customColors: {
      primary: normalizeHex(theme.customColors.primary),
      secondary: normalizeHex(theme.customColors.secondary),
      accent: normalizeHex(theme.customColors.accent),
      highlight: normalizeHex(theme.customColors.highlight),
    },
  }
}

export function validateImportedThemeJson(rawText: string): {
  valid: boolean
  theme?: ThemePreferenceState
  error?: string
} {
  if (!rawText || rawText.length > 8192) {
    return { valid: false, error: 'Theme file is empty or exceeds the 8 KB safety limit.' }
  }
  const lowered = rawText.toLowerCase()
  if (
    lowered.includes('<script') ||
    lowered.includes('javascript:') ||
    lowered.includes('url(') ||
    lowered.includes('http://') ||
    lowered.includes('https://')
  ) {
    return {
      valid: false,
      error: 'Rejected unsafe content: theme configurations permit only preset IDs and #RRGGBB hex values.',
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { valid: false, error: 'Invalid JSON syntax in theme configuration.' }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Theme configuration must be a JSON object.' }
  }

  const obj = parsed as Record<string, unknown>
  if (obj.schema !== 'civic-atlas-theme-v1') {
    return { valid: false, error: 'Unsupported schema. Expected "civic-atlas-theme-v1".' }
  }

  const presetId = typeof obj.presetId === 'string' && obj.presetId in THEME_PRESETS
    ? (obj.presetId as ThemePresetId)
    : null
  if (!presetId) {
    return { valid: false, error: 'Unknown or missing presetId.' }
  }

  const mode = obj.mode === 'light' || obj.mode === 'dark' || obj.mode === 'system'
    ? (obj.mode as AppearanceMode)
    : null
  if (!mode) {
    return { valid: false, error: 'Invalid appearance mode (expected light, dark, or system).' }
  }

  const useCustomColors = Boolean(obj.useCustomColors)
  const rawCustom = obj.customColors
  if (!rawCustom || typeof rawCustom !== 'object' || Array.isArray(rawCustom)) {
    return { valid: false, error: 'Missing customColors object.' }
  }

  const cObj = rawCustom as Record<string, unknown>
  for (const key of ['primary', 'secondary', 'accent', 'highlight'] as const) {
    const val = cObj[key]
    if (typeof val !== 'string' || !HEX_COLOR_RE.test(val.trim())) {
      return {
        valid: false,
        error: `Invalid HEX color for "${key}". Expected #RRGGBB format.`,
      }
    }
  }

  return {
    valid: true,
    theme: {
      presetId,
      mode,
      useCustomColors,
      customColors: {
        primary: (cObj.primary as string).trim().toUpperCase(),
        secondary: (cObj.secondary as string).trim().toUpperCase(),
        accent: (cObj.accent as string).trim().toUpperCase(),
        highlight: (cObj.highlight as string).trim().toUpperCase(),
      },
    },
  }
}
