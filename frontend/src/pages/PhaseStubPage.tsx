import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface PhaseStubPageProps {
  title: string
  phaseLabel: string
  description: string
}

export function PhaseStubPage({ title, phaseLabel, description }: PhaseStubPageProps) {
  return (
    <AppShell title={title} subtitle={`${phaseLabel} • Foundation route registered in React Router`}>
      <Card className="max-w-2xl border-whisper-lavender bg-pure-white shadow-xs">
        <CardHeader>
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-hyper-indigo">
            {phaseLabel}
          </div>
          <CardTitle className="font-brand text-2xl text-deep-violet-ink">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-violet">
          <p>{description}</p>
          <p>
            The Phase 1 frontend-to-backend vertical slice is active on{' '}
            <strong className="text-deep-violet-ink">Property Records</strong>, fetching synthetic
            parcels from FastAPI + SQLite.
          </p>
          <Button asChild className="bg-hyper-indigo text-pure-white hover:bg-electric-violet">
            <Link to="/app/properties">
              <span>Inspect Live Property Records Slice</span>
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  )
}
