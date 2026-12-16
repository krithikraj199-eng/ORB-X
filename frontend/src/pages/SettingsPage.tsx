import { useState, type FormEvent } from 'react'
import { CheckCircle2, RotateCcw, ShieldCheck, Sliders, User } from 'lucide-react'

import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useHealth } from '@/hooks/useHealth'
import { usePreferences } from '@/hooks/usePreferences'

export function SettingsPage() {
  const { health } = useHealth()
  const { preferences, updatePreferences, resetPreferences } = usePreferences()
  const [labelDraft, setLabelDraft] = useState(preferences.assessorLabel)
  const [savedBanner, setSavedBanner] = useState(false)

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault()
    const clean = labelDraft.trim() || 'Municipal Assessor'
    updatePreferences({ assessorLabel: clean })
    setLabelDraft(clean)
    setSavedBanner(true)
    window.setTimeout(() => setSavedBanner(false), 2000)
  }

  return (
    <AppShell
      title="Settings & Profile"
      subtitle="Workstation preferences, accessibility controls, and live Member 2 engine metadata."
      headerActions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            resetPreferences()
            setLabelDraft('Municipal Assessor')
          }}
          className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Reset Defaults
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Staff Demo Profile Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <User className="h-4 w-4 text-hyper-indigo" />
              Assessor Profile (Demo Session)
            </CardTitle>
            <span className="rounded-full bg-soft-lavender/60 px-2.5 py-0.5 font-mono text-[10px] font-bold text-electric-violet">
              LOCAL SESSION
            </span>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="settings-assessor-label"
                  className="mb-1.5 block font-semibold text-deep-violet-ink"
                >
                  Assessor Display Name
                </label>
                <Input
                  id="settings-assessor-label"
                  name="assessorLabel"
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  className="h-10 border-whisper-lavender bg-frost-grey/60 text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <Button
                  type="submit"
                  className="bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
                >
                  Save Profile Label
                </Button>
                {savedBanner && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved cleanly
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Accessibility & Visual Controls */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <Sliders className="h-4 w-4 text-hyper-indigo" />
              Appearance &amp; Accessibility Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Reduce Motion</div>
                <div className="text-[11px] text-slate-violet">
                  Disables chart transitions, map flyTo animations &amp; Motion springs
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.reduceMotion}
                onChange={(e) => updatePreferences({ reduceMotion: e.target.checked })}
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">High-Contrast Map Markers</div>
                <div className="text-[11px] text-slate-violet">
                  Increases GIS marker radius and Deep Violet Ink outline contrast
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.highContrastMarkers}
                onChange={(e) =>
                  updatePreferences({ highContrastMarkers: e.target.checked })
                }
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Compact Table Row Density</div>
                <div className="text-[11px] text-slate-violet">
                  Tighter row spacing in Property Records and Audit Centre
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.compactDensity}
                onChange={(e) => updatePreferences({ compactDensity: e.target.checked })}
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Collapsed Sidebar by Default</div>
                <div className="text-[11px] text-slate-violet">
                  Launch operational routes with the compact 72px icon rail
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.defaultSidebarCollapsed}
                onChange={(e) =>
                  updatePreferences({ defaultSidebarCollapsed: e.target.checked })
                }
                className="h-4 w-4 accent-electric-violet"
              />
            </label>
          </CardContent>
        </Card>

        {/* Engine Metadata Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <ShieldCheck className="h-4 w-4 text-hyper-indigo" />
              Active Backend &amp; Engine Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Engine Mode</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.assessment_engine_mode ?? 'member2_live'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Engine Version</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.engine_version ?? 'member2-v1.0'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Methodology Version</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.methodology_version ?? '2026.1-tn-demo'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Persisted Parcels</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.property_count ?? 0} across {health?.total_wards ?? 20} wards
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-violet">Assessment Year</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.assessment_year ?? 2026}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Disclosure Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
              Demonstration Data &amp; GIS Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-slate-violet">
            <p>
              The default 500-property roll integrated from Member 2 contains demonstration coordinates in the Tamil Nadu / Chennai region (13.00–13.15°N, 80.15–80.30°E).
            </p>
            <p>
              No fabricated municipal ward boundary polygons, street addresses, or unverified annual tax billing periods are asserted by CIVIC ATLAS.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
