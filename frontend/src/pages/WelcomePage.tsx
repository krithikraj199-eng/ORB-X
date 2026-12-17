import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  Building2,
  Calculator,
  Layers,
  MapPin,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import heroSculptureWebp from '@/assets/civic-sculpture-hero.webp'
import obsidianSculptureWebp from '@/assets/civic-sculpture-obsidian.webp'
import gisPreviewWebp from '@/assets/previews/gis-preview.webp'
import overviewPreviewWebp from '@/assets/previews/overview-preview.webp'
import propertiesPreviewWebp from '@/assets/previews/properties-preview.webp'
import { HeroIsometricCity } from '@/components/artwork/HeroIsometricCity'
import { SpatialAuditPreviewCard } from '@/components/artwork/SpatialAuditPreviewCard'
import { OrbXLogo } from '@/components/brand/OrbXLogo'
import { Button } from '@/components/ui/button'
import { usePreferences } from '@/hooks/usePreferences'
import { formatEngineLabel, formatNumber } from '@/lib/formatters'
import { fetchHealth } from '@/services/api'
import type { HealthResponse } from '@/types/property'

gsap.registerPlugin(ScrollTrigger)

interface CapabilityItem {
  num: string
  title: string
  shortLabel: string
  description: string
  badge: string
  route: string
}

const CAPABILITIES: CapabilityItem[] = [
  {
    num: '01',
    title: 'Spatial Intelligence',
    shortLabel: 'Spatial Mapping',
    description:
      'Interactive React Leaflet parcel mapping auto-fitted to valid geospatial coordinates, with OpenStreetMap street context, audit-status pin encoding, and discrepancy halos.',
    badge: 'Leaflet + GIS Filter',
    route: '/app/gis',
  },
  {
    num: '02',
    title: 'Property Assessment',
    shortLabel: 'Assessment Studio',
    description:
      'Server-side tax estimation applying category base rates, construction multipliers, and capped age depreciation strictly on built-up area (sqft).',
    badge: 'Assessment Engine v2.0',
    route: '/app/assessments',
  },
  {
    num: '03',
    title: 'Audit Intelligence',
    shortLabel: 'Audit Triage',
    description:
      'Automated tolerance-based classification into Matched, Under-assessed, Over-assessed, and Missing data while keeping human assessor verification decoupled.',
    badge: '±5.0% Audit Engine',
    route: '/app/audit',
  },
  {
    num: '04',
    title: 'Data Management',
    shortLabel: 'CSV Ingestion',
    description:
      'Dry-run CSV schema validation, duplicate property_id detection, numeric coercion checks, invalid-coordinate quarantine, and transactional SQLite ingestion.',
    badge: 'Schema & GIS Guard',
    route: '/app/data',
  },
]

const WORKFLOW_STAGES = [
  {
    step: 'Stage 01',
    label: 'Municipal Property Records',
    detail: 'Structured roll ingestion & deduplication across 13 core inputs',
    Icon: Building2,
  },
  {
    step: 'Stage 02',
    label: 'Geographic Intelligence',
    detail: 'Coordinate validation & ward-level spatial clustering',
    Icon: MapPin,
  },
  {
    step: 'Stage 03',
    label: 'Property Tax Estimation',
    detail: 'Built-up area × base rate × multiplier × (1 − depreciation)',
    Icon: Calculator,
  },
  {
    step: 'Stage 04',
    label: 'Discrepancy Detection',
    detail: 'Automated variance scoring & severity prioritization',
    Icon: Layers,
  },
  {
    step: 'Stage 05',
    label: 'Human Audit Verification',
    detail: 'Assessor review notes & CSV audit export preserved across runs',
    Icon: ShieldCheck,
  },
]

type PreviewTabId = 'gis' | 'overview' | 'properties'

const PREVIEW_TABS: Array<{
  id: PreviewTabId
  label: string
  route: string
  image: string
  alt: string
  callouts: Array<{ title: string; body: string }>
}> = [
  {
    id: 'gis',
    label: 'GIS Workspace',
    route: '/app/gis',
    image: gisPreviewWebp,
    alt: 'Actual screenshot of the ORB-X GIS Intelligence Workspace showing plotted parcel markers over OpenStreetMap',
    callouts: [
      {
        title: 'COORDINATE HYGIENE',
        body: 'Validates latitude and longitude coordinates during dataset preprocessing so invalid spatial records never distort map plots.',
      },
      {
        title: 'SEMANTIC MARKERS & HALOS',
        body: 'Color-encodes Matched (#0D9488), Under-assessed (#E11D48), Over-assessed (#D97706), and Missing data (#475569) with discrepancy halo overlays.',
      },
    ],
  },
  {
    id: 'overview',
    label: 'Executive Overview',
    route: '/app/overview',
    image: overviewPreviewWebp,
    alt: 'Actual screenshot of the ORB-X Executive Overview Dashboard displaying ward tax charts and audit breakdown',
    callouts: [
      {
        title: 'WARD TELEMETRY',
        body: 'Compares recorded roll totals against calculated tax estimates across all 20 municipal wards using Recharts visualizations.',
      },
      {
        title: 'TRANSPARENT COVERAGE',
        body: 'Separates assessable records from missing-data exclusions so financial gaps remain auditable and verifiable.',
      },
    ],
  },
  {
    id: 'properties',
    label: 'Property & Audit Drawer',
    route: '/app/properties',
    image: propertiesPreviewWebp,
    alt: 'Actual screenshot of the ORB-X Property Records table and calculation inspection drawer for parcel P0001',
    callouts: [
      {
        title: 'FORMULA TRANSPARENCY',
        body: 'Inspect built-up tax area, base rate, construction multiplier, depreciation percentage, and signed gap per parcel.',
      },
      {
        title: 'DECOUPLED FIELD REVIEW',
        body: 'Field inspectors record Verified, Disputed, or Resolved decisions cleanly without altering engine audit classifications.',
      },
    ],
  },
]

export function WelcomePage() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const sculptureStageRef = useRef<HTMLDivElement | null>(null)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeCapability, setActiveCapability] = useState(0)
  const [activePreview, setActivePreview] = useState<PreviewTabId>('gis')
  const [heroArtMode, setHeroArtMode] = useState<'sculpture' | 'cad'>('sculpture')
  const [liveHealth, setLiveHealth] = useState<HealthResponse | null>(null)

  useEffect(() => {
    let active = true
    fetchHealth()
      .then((data) => {
        if (active) setLiveHealth(data)
      })
      .catch(() => {
        // Welcome page gracefully omits live numbers if backend is offline
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const rootEl = rootRef.current
    if (!rootEl) return

    const mm = gsap.matchMedia()

    mm.add(
      {
        motionOk: '(prefers-reduced-motion: no-preference)',
        reduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const isReduced = Boolean(context.conditions?.reduced)
        if (isReduced) {
          gsap.set('.hero-reveal-word, .hero-stagger-fade, .capability-row, .workflow-card', {
            clearProps: 'all',
          })
          return
        }

        const ctx = gsap.context(() => {
          // Masked typographic reveal for SMARTER CITIES. CLEARER DECISIONS.
          gsap.from('.hero-reveal-word', {
            yPercent: 108,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          })

          gsap.from('.hero-stagger-fade', {
            y: 18,
            opacity: 0,
            duration: 0.6,
            stagger: 0.09,
            delay: 0.16,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          })

          // Ambient gentle levitation for 3D sculptural container
          gsap.to('.hero-float-sculpture', {
            y: -8,
            duration: 3.4,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          })

          // Subtle rotating orbit ring inside hero backdrop
          gsap.to('.hero-orbit-ring', {
            rotation: 360,
            transformOrigin: '50% 50%',
            duration: 48,
            repeat: -1,
            ease: 'none',
          })

          // Scroll-triggered pipeline cards & capability list
          gsap.from('.workflow-card', {
            scrollTrigger: {
              trigger: '.workflow-strip',
              start: 'top 84%',
              once: true,
            },
            y: 22,
            opacity: 0,
            duration: 0.5,
            stagger: 0.07,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          })

          gsap.from('.capability-row', {
            scrollTrigger: {
              trigger: '.capabilities-list',
              start: 'top 82%',
              once: true,
            },
            y: 20,
            opacity: 0,
            duration: 0.52,
            stagger: 0.09,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          })
        }, rootEl)

        // Lightweight desktop-only pointer parallax on sculpture stage
        const stage = sculptureStageRef.current
        const isFinePointer = window.matchMedia('(pointer: fine)').matches
        let moveHandler: ((e: PointerEvent) => void) | null = null
        let leaveHandler: (() => void) | null = null

        if (stage && isFinePointer) {
          const xTo = gsap.quickTo(stage, 'x', { duration: 0.5, ease: 'power3.out' })
          const yTo = gsap.quickTo(stage, 'y', { duration: 0.5, ease: 'power3.out' })

          moveHandler = (e: PointerEvent) => {
            const rect = stage.getBoundingClientRect()
            const normX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
            const normY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
            xTo(Math.max(-1, Math.min(1, normX)) * 10)
            yTo(Math.max(-1, Math.min(1, normY)) * 8)
          }
          leaveHandler = () => {
            xTo(0)
            yTo(0)
          }
          stage.addEventListener('pointermove', moveHandler)
          stage.addEventListener('pointerleave', leaveHandler)
        }

        return () => {
          ctx.revert()
          if (stage && moveHandler && leaveHandler) {
            stage.removeEventListener('pointermove', moveHandler)
            stage.removeEventListener('pointerleave', leaveHandler)
          }
        }
      }
    )

    return () => mm.revert()
  }, [])

  const selectedPreview =
    PREVIEW_TABS.find((t) => t.id === activePreview) ?? PREVIEW_TABS[0]
  const { preferences } = usePreferences()
  const activePreset = preferences.theme.presetId
  const activeSculptureImg =
    !preferences.theme.useCustomColors && activePreset === 'electric-violet'
      ? heroSculptureWebp
      : !preferences.theme.useCustomColors && activePreset === 'obsidian-copper'
        ? obsidianSculptureWebp
        : null

  return (
    <div ref={rootRef} className="min-h-dvh overflow-x-hidden bg-surface text-ink">
      {/* =================================================================== */}
      {/* 1. FULL-BLEED OBSIDIAN & COPPER ARCHITECTURAL HERO                  */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden hero-gradient text-[var(--ca-hero-fg)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cadastral-grid"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--ca-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--ca-grid-line) 1px, transparent 1px)',
          }}
        />
        {/* Top Minimal Editorial Header */}
        <header className="relative z-20 mx-auto flex w-full max-w-[1380px] items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <Link to="/" aria-label="ORB-X Home" className="shrink-0">
            <OrbXLogo variant="on-hero" showTagline />
          </Link>

          <nav
            aria-label="Primary Editorial Navigation"
            className="hidden items-center gap-8 text-sm font-medium text-[var(--ca-hero-muted)] md:flex"
          >
            <a href="#platform" className="transition-colors hover:text-[var(--ca-hero-fg)]">
              Platform
            </a>
            <a href="#capabilities" className="transition-colors hover:text-[var(--ca-hero-fg)]">
              Capabilities
            </a>
            <a href="#preview" className="transition-colors hover:text-[var(--ca-hero-fg)]">
              Workspace Preview
            </a>
            <Link to="/app/gis" className="transition-colors hover:text-[var(--ca-hero-fg)]">
              GIS Map
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Button
              asChild
              className="hidden min-h-[40px] rounded-full bg-brand-accent px-5 text-sm font-bold text-brand-accent-fg shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-90 sm:inline-flex"
            >
              <Link to="/login">Staff Login</Link>
            </Button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[var(--ca-hero-fg)] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="relative z-20 mx-5 mb-4 flex flex-col gap-2 rounded-2xl border border-white/20 bg-hero-end/95 p-4 text-sm font-medium backdrop-blur-md md:hidden"
          >
            <a
              href="#platform"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[var(--ca-hero-muted)] hover:bg-white/10 hover:text-[var(--ca-hero-fg)]"
            >
              Platform Workflow
            </a>
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[var(--ca-hero-muted)] hover:bg-white/10 hover:text-[var(--ca-hero-fg)]"
            >
              01–04 Capabilities
            </a>
            <a
              href="#preview"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[var(--ca-hero-muted)] hover:bg-white/10 hover:text-[var(--ca-hero-fg)]"
            >
              Live Application Preview
            </a>
            <div className="mt-1 grid grid-cols-2 gap-2 border-t border-white/15 pt-2">
              <Button asChild className="rounded-full bg-brand-accent font-bold text-brand-accent-fg">
                <Link to="/app/overview">Explore Platform</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full border-white/30 bg-transparent text-[var(--ca-hero-fg)] hover:bg-white/10"
              >
                <Link to="/login">Staff Login</Link>
              </Button>
            </div>
          </nav>
        )}

        {/* Main Hero Asymmetric Grid */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1380px] grid-cols-1 items-center gap-10 px-5 pt-4 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-10 lg:pt-8 lg:pb-24">
          {/* Left Typographic Composition */}
          <div className="relative z-10 space-y-6 lg:col-span-6">
            <div className="hero-stagger-fade inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/8 px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider text-[var(--ca-hero-muted)]">
              <span className="h-2 w-2 rounded-full bg-brand-accent" />
              URBAN SPATIAL INTELLIGENCE · GIS &amp; TAX AUDIT
            </div>

            <h1 className="font-display text-[clamp(2.35rem,5.7vw,4.95rem)] font-extrabold leading-[0.94] tracking-[-0.03em]">
              <span className="block overflow-hidden pb-1">
                <span className="hero-reveal-word block text-[var(--ca-hero-fg)]">SMARTER</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-reveal-word block text-hero-highlight">CITIES.</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-reveal-word block text-[var(--ca-hero-fg)]">CLEARER</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-reveal-word block text-hero-highlight">DECISIONS.</span>
              </span>
            </h1>

            <p className="hero-stagger-fade max-w-xl text-base leading-relaxed text-[var(--ca-hero-muted)] sm:text-[17px]">
              ORB-X (Optimized Revenue &amp; Building Exploration) unifies municipal property rolls, geospatial parcel intelligence, Python tax estimation, automated discrepancy auditing, and field verification inside one urban spatial intelligence platform.
            </p>

            <div className="hero-stagger-fade flex flex-wrap items-center gap-4 pt-1">
              <Button
                asChild
                size="lg"
                className="min-h-[48px] rounded-full bg-brand-accent px-7 text-sm font-bold text-brand-accent-fg shadow-lg transition-all duration-150 hover:-translate-y-0.5 hover:opacity-90 active:scale-[0.985]"
              >
                <Link to="/app/overview">
                  <span>Explore Platform</span>
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>

              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[var(--ca-hero-fg)] transition-colors hover:bg-white/15"
              >
                <span>Staff Login</span>
              </Link>
            </div>
          </div>

          {/* Right Floating 3D Isometric Sculpture & Cartographic Telemetry */}
          <div className="relative flex flex-col items-center justify-center lg:col-span-6">
            {/* Stationary Interactive Layer Toggle Pill */}
            <div className="relative flex w-full max-w-[580px] flex-col items-center justify-center">
              <div className="mb-2 flex w-full items-center justify-between px-1 sm:mb-0 sm:justify-start">
                <div className="relative z-20 flex items-center gap-1 rounded-xl border border-white/20 bg-black/45 p-1 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => setHeroArtMode('sculpture')}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider transition-colors ${
                      heroArtMode === 'sculpture'
                        ? 'bg-brand-accent text-brand-accent-fg'
                        : 'text-[var(--ca-hero-muted)] hover:text-[var(--ca-hero-fg)]'
                    }`}
                  >
                    3D SCULPTURE
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroArtMode('cad')}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider transition-colors ${
                      heroArtMode === 'cad'
                        ? 'bg-brand-accent text-brand-accent-fg'
                        : 'text-[var(--ca-hero-muted)] hover:text-[var(--ca-hero-fg)]'
                    }`}
                  >
                    VECTOR CAD
                  </button>
                </div>
              </div>

              <div
                ref={sculptureStageRef}
                className="hero-float-sculpture relative flex w-full items-center justify-center"
              >
                {/* Concentric Cartographic Vector Orbit Layer */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 600 500"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <g className="hero-orbit-ring" opacity="0.45">
                    <ellipse
                      cx="300"
                      cy="255"
                      rx="274"
                      ry="205"
                      fill="none"
                      stroke="var(--ca-brand-highlight)"
                      strokeWidth="1.25"
                      strokeDasharray="6 10"
                    />
                  </g>
                  <ellipse
                    cx="300"
                    cy="255"
                    rx="222"
                    ry="165"
                    fill="none"
                    stroke="var(--ca-brand-highlight)"
                    strokeOpacity="0.28"
                    strokeWidth="1"
                  />
                  <circle cx="90" cy="110" r="8" fill="var(--ca-brand-accent)" />
                  <circle cx="90" cy="110" r="15" fill="none" stroke="var(--ca-brand-accent)" strokeOpacity="0.45" />
                  <circle cx="516" cy="368" r="6" fill="var(--ca-brand-accent)" />
                  <g stroke="var(--ca-brand-highlight)" strokeOpacity="0.5" strokeWidth="1.5">
                    <path d="M518 76 V92 M510 84 H526" />
                    <path d="M74 398 V414 M66 406 H82" />
                  </g>
                </svg>

                {/* Seamless Radial-Blended 3D City Sculpture or Multi-Layered Isometric CAD SVG */}
                {heroArtMode === 'sculpture' && activeSculptureImg ? (
                  <img
                    src={activeSculptureImg}
                    alt="Conceptual 3D isometric miniature city architectural sculpture with metallic spatial pins"
                    width={1040}
                    height={780}
                    decoding="async"
                    className="sculpture-feather-mask relative z-10 h-auto w-full max-w-[540px] select-none object-contain"
                  />
                ) : (
                  <HeroIsometricCity className="relative z-10 h-auto w-full max-w-[540px]" />
                )}
              </div>

              {/* Stationary Architectural Sculpture Disclosure Badge */}
              <div className="pointer-events-none relative z-20 mt-2 rounded-xl border border-white/20 bg-black/75 px-3.5 py-2 shadow-lg backdrop-blur-sm sm:absolute sm:right-3 sm:bottom-4 sm:mt-0">
                <div className="font-mono text-[10px] font-bold tracking-wider text-hero-highlight">
                  ARTISTIC BRAND SCULPTURE
                </div>
                <div className="font-mono text-[11px] font-bold text-pure-white">
                  NON-EVIDENTIARY VISUAL
                </div>
              </div>
            </div>

            <p className="mt-2 text-center font-mono text-[11px] uppercase tracking-wider text-[var(--ca-hero-muted)]">
              FIG 01. CONCEPTUAL ISOMETRIC ARCHITECTURAL TOPOLOGY
            </p>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. EDITORIAL PRODUCT INTRODUCTION (5 CONNECTED PIPELINE STAGES)     */}
      {/* =================================================================== */}
      <section
        id="platform"
        className="border-b border-edge bg-canvas py-16 sm:py-20"
      >
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-10">
          <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-brand-accent-ink">
                CONNECTED ASSESSMENT ARCHITECTURE
              </div>
              <h2 className="mt-2 font-brand text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Five synchronized stages from raw parcel roll to verified municipal audit.
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted lg:col-span-5">
              Every tax discrepancy flagged in ORB-X flows deterministically through the server-side tax assessment pipeline while keeping human assessor verification decisions strictly separate.
            </p>
          </div>

          <div className="workflow-strip grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = stage.Icon
              return (
                <div
                  key={stage.step}
                  className="workflow-card flex flex-col justify-between rounded-2xl border border-edge bg-surface p-5 shadow-xs transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand-accent-ink">
                        {stage.step}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-4 font-brand text-base font-bold text-ink">
                      {stage.label}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    {stage.detail}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. INTERACTIVE FEATURE SHOWCASE (01 — 04 EDITORIAL CAPABILITIES)    */}
      {/* =================================================================== */}
      <section id="capabilities" className="bg-surface py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-10">
          {/* Left Interactive Tilted Spatial Audit Engine Card */}
          <div className="lg:col-span-5">
            <SpatialAuditPreviewCard activeIndex={activeCapability} />
          </div>

          {/* Right Editorial Numbered Capability Index (01 — 04) */}
          <div className="lg:col-span-7">
            <h2 className="font-brand text-3xl font-bold tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
              Precision spatial intelligence for every municipal parcel.
            </h2>

            <div className="capabilities-list mt-8 divide-y divide-edge border-t border-b border-edge">
              {CAPABILITIES.map((cap, idx) => {
                const isActive = activeCapability === idx
                return (
                  <div
                    key={cap.num}
                    className={`capability-row transition-colors ${
                      isActive ? 'bg-brand-accent-soft/45' : 'hover:bg-canvas/70'
                    }`}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setActiveCapability(idx)}
                      onFocus={() => setActiveCapability(idx)}
                      onClick={() => setActiveCapability(idx)}
                      aria-expanded={isActive}
                      className="flex w-full items-start gap-4 px-3 py-5 text-left sm:gap-6 sm:px-4"
                    >
                      <span className="pt-0.5 font-mono text-sm font-bold text-brand-accent-ink">
                        {cap.num} —
                      </span>

                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-brand text-lg font-bold text-ink sm:text-xl">
                            {cap.title}
                          </h3>
                          <span className="rounded-full border border-edge bg-canvas px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink-muted">
                            {cap.badge}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-ink-muted">
                          {cap.description}
                        </p>
                        {isActive && (
                          <div className="pt-1.5">
                            <Link
                              to={cap.route}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-brand-accent-ink hover:underline"
                            >
                              <span>Open {cap.shortLabel}</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. REAL APPLICATION PREVIEW (BUILT FOR MUNICIPAL ASSESSORS)         */}
      {/* =================================================================== */}
      <section
        id="preview"
        className="border-t border-edge bg-canvas py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-brand-accent-ink">
                OPERATIONAL WORKSPACE · ACADEMIC DEMONSTRATION ROLL
              </div>
              <h2 className="mt-2 font-brand text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Built for municipal assessors.
              </h2>
            </div>

            {/* Interactive Tab Switcher */}
            <div
              role="tablist"
              aria-label="Application Workspace Previews"
              className="inline-flex flex-wrap gap-1.5 rounded-full border border-edge bg-surface p-1.5 shadow-xs"
            >
              {PREVIEW_TABS.map((tab) => {
                const selected = tab.id === activePreview
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActivePreview(tab.id)}
                    className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-all ${
                      selected
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Genuine Application Preview Window */}
          <div className="mt-8 overflow-hidden rounded-3xl border border-edge bg-surface shadow-lg">
            {/* Browser Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-edge" />
                <span className="h-2.5 w-2.5 rounded-full bg-edge" />
                <span className="h-2.5 w-2.5 rounded-full bg-edge" />
                <span className="ml-2 font-mono text-xs text-ink-muted">
                  orb-x // {selectedPreview.route}
                </span>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full border border-edge bg-brand-accent-soft/60 px-3 py-1 font-mono text-[11px] font-bold text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                {liveHealth
                  ? `LIVE API TELEMETRY · ${formatNumber(liveHealth.property_count)} PARCELS · ${liveHealth.total_wards} WARDS`
                  : 'APPLICATION WORKSPACE PREVIEW · SYNTHETIC DATASET (2026)'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12 lg:p-6">
              <div className="overflow-hidden rounded-2xl border border-edge bg-canvas lg:col-span-8">
                <img
                  src={selectedPreview.image}
                  alt={selectedPreview.alt}
                  width={1080}
                  height={675}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 lg:col-span-4">
                <div className="space-y-4">
                  {selectedPreview.callouts.map((callout) => (
                    <div
                      key={callout.title}
                      className="rounded-2xl border border-edge bg-canvas/70 p-4"
                    >
                      <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand-accent-ink">
                        {callout.title}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                        {callout.body}
                      </p>
                    </div>
                  ))}

                  {/* Public API Readiness Snapshot (never exposes protected tax figures before login) */}
                  {liveHealth && (
                    <div className="rounded-2xl border border-edge bg-brand-accent-soft/30 p-4 text-xs">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand-accent-ink">
                        LIVE ENGINE TELEMETRY (PUBLIC)
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2.5">
                        <div>
                          <div className="text-ink-muted">Registered Parcels</div>
                          <div className="font-mono font-bold text-ink">
                            {formatNumber(liveHealth.property_count)} across {liveHealth.total_wards} wards
                          </div>
                        </div>
                        <div>
                          <div className="text-ink-muted">Assessment Engine</div>
                          <div className="font-mono font-bold text-ink">
                            {formatEngineLabel(liveHealth.engine_version)} ({liveHealth.assessment_year})
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  asChild
                  size="lg"
                  className="min-h-[46px] w-full rounded-full bg-brand-accent font-bold text-brand-accent-fg hover:opacity-90"
                >
                  <Link to={selectedPreview.route}>
                    <span>Open {selectedPreview.label}</span>
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex justify-center">
                <Button
                  asChild
                  size="lg"
                  className="min-h-[50px] rounded-full bg-primary px-8 text-sm font-bold text-primary-foreground shadow-md transition-transform hover:-translate-y-0.5 hover:opacity-90"
                >
              <Link to="/app/overview">
                <span>Explore Full Platform</span>
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. EDITORIAL FOOTER                                                 */}
      {/* =================================================================== */}
      <footer className="bg-hero text-[var(--ca-hero-muted)]">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-8 px-5 py-12 sm:px-8 lg:flex-row lg:items-center lg:px-10">
          <div className="space-y-2.5">
            <OrbXLogo variant="on-hero" showTagline />
            <p className="max-w-md text-xs leading-relaxed text-[var(--ca-hero-muted)]">
              ORB-X (Optimized Revenue &amp; Building Exploration) — Municipal Property Tax GIS Assessment &amp; Audit Tool. Academic demonstration with synthetic parcel data and hypothetical tax rates; conceptual artwork is non-evidentiary. Basemap data &copy; OpenStreetMap contributors.
            </p>
          </div>

          <nav
            aria-label="Footer Platform Links"
            className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium"
          >
            <Link to="/app/overview" className="hover:text-[var(--ca-hero-fg)]">
              Overview Dashboard
            </Link>
            <Link to="/app/gis" className="hover:text-[var(--ca-hero-fg)]">
              GIS Workspace
            </Link>
            <Link to="/app/properties" className="hover:text-[var(--ca-hero-fg)]">
              Property Records
            </Link>
            <Link to="/app/assessments" className="hover:text-[var(--ca-hero-fg)]">
              Assessment Studio
            </Link>
            <Link to="/app/audit" className="hover:text-[var(--ca-hero-fg)]">
              Audit Centre
            </Link>
            <Link to="/app/data" className="hover:text-[var(--ca-hero-fg)]">
              Data Management
            </Link>
            <Link to="/login" className="text-hero-highlight hover:underline">
              Staff Sign In
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
