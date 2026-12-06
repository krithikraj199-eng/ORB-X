import { ArrowRight, Building2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { CivicAtlasLogo } from '@/components/brand/CivicAtlasLogo'
import { Button } from '@/components/ui/button'

export function WelcomePage() {
  return (
    <div className="min-h-dvh bg-electric-violet text-pure-white bg-cadastral-grid flex flex-col">
      {/* Minimal Top Navigation */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
        <Link to="/" aria-label="CIVIC ATLAS Home">
          <CivicAtlasLogo variant="on-violet" />
        </Link>
        <nav aria-label="Public Navigation" className="hidden items-center gap-8 text-sm font-medium text-soft-lavender md:flex">
          <Link to="/app/overview" className="transition-colors hover:text-pure-white">
            Platform
          </Link>
          <Link to="/app/properties" className="transition-colors hover:text-pure-white">
            Property Records
          </Link>
          <Link to="/app/gis" className="transition-colors hover:text-pure-white">
            GIS Workspace
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Button
            asChild
            className="rounded-full bg-pure-white px-5 font-semibold text-electric-violet hover:bg-soft-lavender"
          >
            <Link to="/login">Staff Login</Link>
          </Button>
        </div>
      </header>

      {/* Asymmetric Foundation Hero (Full artistic GSAP/isometric city built in Phase 2) */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-12 px-6 py-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 font-mono text-xs font-bold tracking-wide text-soft-lavender">
            <span className="h-2 w-2 rounded-full bg-solar-orange" />
            MUNICIPAL GIS &amp; TAX AUDIT INTELLIGENCE
          </span>

          <h1 className="font-display text-[clamp(2.5rem,6vw,5.25rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
            <span className="block text-pure-white">SMARTER</span>
            <span className="block text-deep-violet-ink">CITIES.</span>
            <span className="block text-pure-white">CLEARER</span>
            <span className="block text-deep-violet-ink">DECISIONS.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-soft-lavender sm:text-lg">
            Unify municipal parcel registries, spatial assessment telemetry, and discrepancy auditing into one
            precision GIS workspace. Currently running the Phase 1 foundation shell with live FastAPI integration.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-pure-white px-7 text-sm font-bold text-electric-violet shadow-md transition-transform hover:-translate-y-0.5 hover:bg-soft-lavender"
            >
              <Link to="/app/properties">
                <span>Explore Platform</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-pure-white transition-colors hover:bg-white/10"
            >
              <ShieldCheck className="h-4 w-4 text-solar-orange" />
              <span>Staff Login</span>
            </Link>
          </div>
        </div>

        {/* Conceptual Isometric Vector Preview (Phase 2 expands full sculpture) */}
        <div className="relative flex flex-col items-center justify-center lg:col-span-5">
          <svg
            aria-label="Conceptual isometric cadastral geometry"
            className="w-full max-w-md drop-shadow-2xl"
            viewBox="0 0 420 360"
            fill="none"
          >
            <polygon points="210,36 376,122 210,208 44,122" fill="rgba(255,255,255,0.08)" stroke="#DDD6FE" strokeOpacity="0.45" />
            <polygon points="210,92 356,168 210,244 64,168" fill="rgba(81,69,245,0.45)" stroke="#DDD6FE" strokeOpacity="0.65" />
            {/* Isometric building volumes */}
            <polygon points="170,150 210,130 250,150 210,170" fill="#FFFFFF" />
            <polygon points="170,150 210,170 210,242 170,222" fill="#DDD6FE" />
            <polygon points="210,170 250,150 250,222 210,242" fill="#5145F5" />
            <polygon points="256,178 286,162 316,178 286,194" fill="#DDD6FE" />
            <polygon points="256,178 286,194 286,238 256,222" fill="#8B5CF6" />
            <polygon points="286,194 316,178 316,222 286,238" fill="#140E2B" fillOpacity="0.7" />
            {/* Solar Orange Beacon */}
            <circle cx="210" cy="112" r="10" fill="#FF783E" />
            <circle cx="210" cy="112" r="18" stroke="#FF783E" strokeOpacity="0.5" strokeWidth="2" />
            <circle cx="286" cy="150" r="6" fill="#FF783E" />
          </svg>
          <p className="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-soft-lavender/80">
            <Building2 className="h-3.5 w-3.5 text-solar-orange" />
            Conceptual Isometric Spatial Model — Non-Evidentiary
          </p>
        </div>
      </main>
    </div>
  )
}
