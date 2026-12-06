import { ShieldCheck } from 'lucide-react'

import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useHealth } from '@/hooks/useHealth'

export function SettingsPage() {
  const { health } = useHealth()

  return (
    <AppShell
      title="Settings & Engine Metadata"
      subtitle="Runtime configuration, Member 2 assessment engine attribution, and demonstration data disclosures."
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <ShieldCheck className="h-4 w-4 text-hyper-indigo" />
              Active Backend & Engine Status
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

        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
              Demonstration Data & GIS Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-violet leading-relaxed">
            <p>
              The default 500-property roll integrated from Member 2 contains demonstration coordinates in the Tamil Nadu / Chennai region (13.00–13.15°N, 80.15–80.30°E).
            </p>
            <p>
              No fabricated municipal ward boundary polygons, street addresses, or unverified annual billing schedules are asserted by CIVIC ATLAS.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
