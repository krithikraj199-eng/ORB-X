import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { usePreferences } from '@/hooks/usePreferences'
import {
  DEFAULT_THEME_STATE,
  HEX_COLOR_RE,
  THEME_PRESETS,
  THEME_PRESET_LIST,
  auditCustomThemeContrast,
  buildThemeExportPayload,
  pickReadableForeground,
  resolveEffectiveDark,
  validateImportedThemeJson,
  type AppearanceMode,
  type CustomThemeColors,
  type ThemePreferenceState,
  type ThemePresetId,
} from '@/lib/themes'

const MODE_OPTIONS: Array<{ id: AppearanceMode; label: string; Icon: typeof Sun }> = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
]

const COLOR_FIELDS: Array<{
  key: keyof CustomThemeColors
  label: string
  hint: string
}> = [
  { key: 'primary', label: 'Primary Brand / Hero', hint: 'Hero canvas & structural headings' },
  { key: 'secondary', label: 'Navigation Rail', hint: 'Operational sidebar surface' },
  { key: 'accent', label: 'Metallic / CTA Accent', hint: 'Primary actions & focus outlines' },
  { key: 'highlight', label: 'Highlight Tint', hint: 'Headline emphasis & blueprint grid' },
]

export function ThemeStudio() {
  const { preferences, updateTheme, resetTheme } = usePreferences()
  const activeTheme = preferences.theme
  const [draft, setDraft] = useState<ThemePreferenceState>(() => ({
    ...activeTheme,
    customColors: { ...activeTheme.customColors },
  }))
  const [hexInputs, setHexInputs] = useState<Record<keyof CustomThemeColors, string>>(() => ({
    ...activeTheme.customColors,
  }))
  const [hexErrors, setHexErrors] = useState<Partial<Record<keyof CustomThemeColors, string>>>({})
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const draftIsDark = resolveEffectiveDark(draft.mode)
  const activePresetDef = THEME_PRESETS[draft.presetId] ?? THEME_PRESETS['obsidian-copper']

  const previewColors = useMemo<CustomThemeColors>(
    () =>
      draft.useCustomColors
        ? draft.customColors
        : {
            primary: activePresetDef.colors.primary,
            secondary: activePresetDef.colors.secondary,
            accent: activePresetDef.colors.accent,
            highlight: activePresetDef.colors.highlight,
          },
    [draft.useCustomColors, draft.customColors, activePresetDef]
  )

  const contrastFindings = useMemo(
    () => auditCustomThemeContrast(previewColors, draftIsDark),
    [previewColors, draftIsDark]
  )
  const hasContrastWarning = contrastFindings.some((f) => !f.passes)

  const isDirty =
    draft.presetId !== activeTheme.presetId ||
    draft.mode !== activeTheme.mode ||
    draft.useCustomColors !== activeTheme.useCustomColors ||
    draft.customColors.primary !== activeTheme.customColors.primary ||
    draft.customColors.secondary !== activeTheme.customColors.secondary ||
    draft.customColors.accent !== activeTheme.customColors.accent ||
    draft.customColors.highlight !== activeTheme.customColors.highlight

  const handleSelectPreset = (presetId: ThemePresetId) => {
    const p = THEME_PRESETS[presetId]
    const nextCustom: CustomThemeColors = {
      primary: p.colors.primary,
      secondary: p.colors.secondary,
      accent: p.colors.accent,
      highlight: p.colors.highlight,
    }
    setDraft((prev) => ({
      ...prev,
      presetId,
      useCustomColors: false,
      customColors: nextCustom,
    }))
    setHexInputs(nextCustom)
    setHexErrors({})
    setFeedback(null)
  }

  const handleColorPick = (key: keyof CustomThemeColors, hex: string) => {
    const upper = hex.toUpperCase()
    setDraft((prev) => ({
      ...prev,
      useCustomColors: true,
      customColors: { ...prev.customColors, [key]: upper },
    }))
    setHexInputs((prev) => ({ ...prev, [key]: upper }))
    setHexErrors((prev) => ({ ...prev, [key]: undefined }))
    setFeedback(null)
  }

  const handleHexTextChange = (key: keyof CustomThemeColors, raw: string) => {
    setHexInputs((prev) => ({ ...prev, [key]: raw }))
    const trimmed = raw.trim().toUpperCase()
    if (HEX_COLOR_RE.test(trimmed)) {
      setDraft((prev) => ({
        ...prev,
        useCustomColors: true,
        customColors: { ...prev.customColors, [key]: trimmed },
      }))
      setHexErrors((prev) => ({ ...prev, [key]: undefined }))
    } else {
      setHexErrors((prev) => ({ ...prev, [key]: 'Use #RRGGBB format (e.g. #B87333)' }))
    }
    setFeedback(null)
  }

  const handleApplyTheme = () => {
    if (Object.values(hexErrors).some(Boolean)) {
      setFeedback({ ok: false, msg: 'Fix invalid HEX color inputs before applying the theme.' })
      return
    }
    updateTheme(draft)
    setFeedback({
      ok: true,
      msg: `Applied ${activePresetDef.name}${draft.useCustomColors ? ' (Custom)' : ''} in ${draft.mode} appearance.`,
    })
  }

  const handleResetObsidian = () => {
    resetTheme()
    const fresh: ThemePreferenceState = {
      ...DEFAULT_THEME_STATE,
      customColors: { ...DEFAULT_THEME_STATE.customColors },
    }
    setDraft(fresh)
    setHexInputs(fresh.customColors)
    setHexErrors({})
    setFeedback({ ok: true, msg: 'Reset visual identity to Obsidian & Copper (Light default).' })
  }

  const handleExportTheme = () => {
    const payload = buildThemeExportPayload(draft)
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `civic-atlas-theme-${draft.presetId}.json`
    a.click()
    URL.revokeObjectURL(url)
    setFeedback({ ok: true, msg: `Exported ${payload.presetId} configuration JSON.` })
  }

  const handleImportTheme = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const text = await file.text()
    const res = validateImportedThemeJson(text)
    if (!res.valid || !res.theme) {
      setFeedback({ ok: false, msg: res.error ?? 'Invalid theme configuration file.' })
      return
    }
    setDraft(res.theme)
    setHexInputs(res.theme.customColors)
    setHexErrors({})
    updateTheme(res.theme)
    setFeedback({
      ok: true,
      msg: `Imported and applied validated theme "${THEME_PRESETS[res.theme.presetId].name}".`,
    })
  }

  const previewSurfaceBg = draftIsDark ? activePresetDef.colors.darkSurface : '#FFFFFF'
  const previewCanvasBg = draftIsDark ? activePresetDef.colors.darkBg : activePresetDef.colors.porcelainBg
  const previewInk = draftIsDark ? activePresetDef.colors.darkText : '#18181B'
  const previewAccentFg = pickReadableForeground(previewColors.accent, '#FFFFFF', '#18181B')

  return (
    <Card className="border-edge bg-surface shadow-xs lg:col-span-2" data-testid="theme-studio">
      <CardHeader className="flex flex-col gap-3 border-b border-edge pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-ink">
            <Palette className="h-4 w-4 text-brand-accent-ink" />
            Theme Studio — Visual Identity &amp; Appearance
          </CardTitle>
          <p className="mt-0.5 text-xs text-ink-muted">
            Select a curated architectural palette or customize HEX tokens with live WCAG AA accessibility checking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetObsidian}
            className="h-8 border-edge bg-canvas text-xs font-semibold text-ink"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset to Obsidian &amp; Copper
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleApplyTheme}
            className="h-8 bg-brand-accent px-4 text-xs font-bold text-brand-accent-fg hover:opacity-90"
          >
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Apply Theme
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5 text-xs">
        {feedback && (
          <Alert
            role="status"
            className={
              feedback.ok
                ? 'border-status-verified/40 bg-status-verified-bg/45 text-status-verified-ink'
                : 'border-status-flagged/40 bg-status-flagged-bg/45 text-status-flagged-ink'
            }
          >
            <AlertDescription className="flex items-center gap-2 text-xs font-medium">
              {feedback.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.msg}</span>
            </AlertDescription>
          </Alert>
        )}

        {isDirty && !feedback && (
          <div className="rounded-xl border border-brand-accent/45 bg-brand-accent-soft/45 px-3.5 py-2 font-mono text-[11px] font-semibold text-ink">
            Previewing unapplied theme changes — click <strong>Apply Theme</strong> to save globally.
          </div>
        )}

        {/* 1. Curated Preset Grid */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Curated Visual Presets (Obsidian &amp; Copper Default)
            </span>
            <div className="inline-flex rounded-xl border border-edge bg-canvas p-1" role="group" aria-label="Appearance mode selector">
              {MODE_OPTIONS.map(({ id, label, Icon }) => {
                const selected = draft.mode === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, mode: id }))
                      setFeedback(null)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      selected
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {THEME_PRESET_LIST.map((preset) => {
              const selected = draft.presetId === preset.id && !draft.useCustomColors
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-preset-id={preset.id}
                  aria-pressed={selected}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-brand-accent bg-brand-accent-soft/35 ring-1 ring-brand-accent'
                      : 'border-edge bg-canvas/55 hover:border-brand-accent/50 hover:bg-canvas'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 font-brand text-sm font-bold text-ink">
                        <span>{preset.name}</span>
                        {preset.isDefault && (
                          <span className="rounded bg-brand-accent px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-brand-accent-fg">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{preset.subtitle}</p>
                    </div>
                    {selected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-brand-accent-fg">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  {/* Color Swatch Strip */}
                  <div className="mt-3 flex items-center gap-1.5">
                    {[
                      preset.colors.primary,
                      preset.colors.secondary,
                      preset.colors.accent,
                      preset.colors.highlight,
                      preset.colors.neutral,
                    ].map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-4 flex-1 rounded border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 2. Live Preview + Custom Color Pickers & Contrast Validator */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Live Appearance Preview Stage */}
          <div className="space-y-2.5 xl:col-span-5">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Live Appearance Preview ({draftIsDark ? 'Dark' : 'Light'})
            </div>
            <div
              className="overflow-hidden rounded-2xl border border-edge shadow-sm"
              style={{ backgroundColor: previewCanvasBg, color: previewInk }}
            >
              {/* Mock Sidebar + Workspace Preview */}
              <div className="grid grid-cols-12">
                <div
                  className="col-span-4 flex flex-col justify-between p-3"
                  style={{
                    backgroundColor: previewColors.secondary,
                    color: pickReadableForeground(previewColors.secondary),
                  }}
                >
                  <div className="font-brand text-xs font-bold lowercase">
                    civic<span style={{ color: previewColors.accent }}>.</span>atlas
                  </div>
                  <div className="my-3 space-y-1.5 text-[10px]">
                    <div
                      className="rounded px-2 py-1 font-semibold"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.14)',
                        borderLeft: `2px solid ${previewColors.accent}`,
                      }}
                    >
                      Overview
                    </div>
                    <div className="px-2 py-0.5 opacity-75">GIS Map</div>
                    <div className="px-2 py-0.5 opacity-75">Audit</div>
                  </div>
                  <div
                    className="font-mono text-[9px] font-bold"
                    style={{ color: previewColors.highlight }}
                  >
                    Engine v2.0
                  </div>
                </div>

                <div className="col-span-8 space-y-2.5 p-3">
                  <div
                    className="rounded-xl p-3"
                    style={{ backgroundColor: previewColors.primary, color: pickReadableForeground(previewColors.primary) }}
                  >
                    <div className="font-display text-[11px] font-extrabold leading-tight">
                      SMARTER{' '}
                      <span style={{ color: previewColors.highlight }}>CITIES.</span>
                    </div>
                    <span
                      className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: previewColors.accent, color: previewAccentFg }}
                    >
                      Explore Platform
                    </span>
                  </div>

                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: previewSurfaceBg,
                      borderColor: draftIsDark ? '#323236' : '#D6D3D1',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] opacity-75">ESTIMATED TAX</span>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold text-white"
                        style={{ backgroundColor: '#0D9488' }}
                      >
                        Matched
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold">₹27,98,366</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Import / Export Theme JSON */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportTheme}
                className="h-8 border-edge bg-canvas text-xs font-semibold text-ink"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Export Theme JSON
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import theme JSON configuration"
                onChange={(e) => void handleImportTheme(e)}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 border-edge bg-canvas text-xs font-semibold text-ink"
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                Import Theme JSON
              </Button>
            </div>
          </div>

          {/* Custom Color Pickers & WCAG Accessibility Audit */}
          <div className="space-y-3 xl:col-span-7">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Custom Palette &amp; Editable HEX Values
              </span>
              {draft.useCustomColors && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
                  <Sparkles className="h-3 w-3 text-brand-accent-ink" />
                  Custom Overrides Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COLOR_FIELDS.map(({ key, label, hint }) => (
                <div key={key} className="rounded-xl border border-edge bg-canvas/55 p-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor={`theme-hex-${key}`} className="font-semibold text-ink">
                      {label}
                    </label>
                    <input
                      type="color"
                      aria-label={`${label} color picker`}
                      value={previewColors[key]}
                      onChange={(e) => handleColorPick(key, e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-edge bg-transparent p-0.5"
                    />
                  </div>
                  <p className="mt-0.5 text-[10px] text-ink-muted">{hint}</p>
                  <Input
                    id={`theme-hex-${key}`}
                    value={hexInputs[key]}
                    maxLength={7}
                    onChange={(e) => handleHexTextChange(key, e.target.value)}
                    className="mt-2 h-8 border-edge bg-surface font-mono text-xs uppercase text-ink"
                  />
                  {hexErrors[key] && (
                    <p className="mt-1 text-[10px] font-semibold text-status-flagged-ink">
                      {hexErrors[key]}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* WCAG AA Contrast Guard & Recommendations */}
            <div
              className={`rounded-xl border p-3.5 ${
                hasContrastWarning
                  ? 'border-status-pending/40 bg-status-pending-bg/40'
                  : 'border-status-verified/35 bg-status-verified-bg/35'
              }`}
            >
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                <span className={hasContrastWarning ? 'text-status-pending-ink' : 'text-status-verified-ink'}>
                  {hasContrastWarning
                    ? 'WCAG Accessibility Notice & Smart Auto-Adjust'
                    : 'WCAG AA Accessibility Check Passed'}
                </span>
                <span className="text-ink-muted">Min 4.5:1 text</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                {contrastFindings.map((finding) => (
                  <div
                    key={finding.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-edge/60 bg-surface/80 px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-ink">{finding.label}: </span>
                      <span className="font-mono font-bold text-ink">
                        {finding.ratio}:1
                      </span>
                      <div className="text-[10px] text-ink-muted">{finding.recommendation}</div>
                    </div>
                    {!finding.passes && finding.suggestedHex && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const targetField: keyof CustomThemeColors =
                            finding.id === 'hero-highlight'
                              ? 'highlight'
                              : finding.id === 'primary-surface'
                                ? 'primary'
                                : 'accent'
                          handleColorPick(targetField, finding.suggestedHex!)
                        }}
                        className="h-7 border-edge bg-canvas font-mono text-[10px] font-bold text-ink"
                      >
                        Use {finding.suggestedHex}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
