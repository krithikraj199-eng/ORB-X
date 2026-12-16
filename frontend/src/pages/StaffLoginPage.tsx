import { useEffect, useRef, useState, type FormEvent } from 'react'
import gsap from 'gsap'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Info,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { LoginIsometricSculpture } from '@/components/artwork/LoginIsometricSculpture'
import { CivicAtlasLogo } from '@/components/brand/CivicAtlasLogo'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const DESTINATION_MODULES = [
  {
    path: '/app/overview',
    label: 'Overview',
    Icon: LayoutDashboard,
  },
  {
    path: '/app/gis',
    label: 'GIS Workspace',
    Icon: MapPin,
  },
  {
    path: '/app/audit',
    label: 'Audit Centre',
    Icon: ShieldCheck,
  },
  {
    path: '/app/properties',
    label: 'Property Records',
    Icon: Building2,
  },
] as const

export function StaffLoginPage() {
  const navigate = useNavigate()
  const leftStageRef = useRef<HTMLDivElement | null>(null)

  const [assessorLabel, setAssessorLabel] = useState('Municipal Assessor')
  const [destination, setDestination] = useState<string>('/app/overview')
  const [rememberLabel, setRememberLabel] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const stage = leftStageRef.current
    if (!stage) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.login-hero-reveal', {
          y: 16,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        })
        gsap.to('.login-float', {
          y: -6,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }, stage)

      const isFinePointer = window.matchMedia('(pointer: fine)').matches
      let moveHandler: ((e: PointerEvent) => void) | null = null
      let leaveHandler: (() => void) | null = null

      if (isFinePointer) {
        const sculpture = stage.querySelector<HTMLElement>('.login-sculpture-wrap')
        if (sculpture) {
          const xTo = gsap.quickTo(sculpture, 'x', { duration: 0.45, ease: 'power3.out' })
          const yTo = gsap.quickTo(sculpture, 'y', { duration: 0.45, ease: 'power3.out' })
          moveHandler = (e: PointerEvent) => {
            const rect = stage.getBoundingClientRect()
            const normX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
            const normY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
            xTo(Math.max(-1, Math.min(1, normX)) * 9)
            yTo(Math.max(-1, Math.min(1, normY)) * 7)
          }
          leaveHandler = () => {
            xTo(0)
            yTo(0)
          }
          stage.addEventListener('pointermove', moveHandler)
          stage.addEventListener('pointerleave', leaveHandler)
        }
      }

      return () => {
        ctx.revert()
        if (moveHandler && leaveHandler) {
          stage.removeEventListener('pointermove', moveHandler)
          stage.removeEventListener('pointerleave', leaveHandler)
        }
      }
    })

    return () => mm.revert()
  }, [])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = assessorLabel.trim()
    if (!trimmed) {
      setError('Enter an assessor display name or municipal badge label to open the demo workspace.')
      return
    }
    setError(null)
    setSubmitting(true)
    if (rememberLabel) {
      try {
        window.sessionStorage.setItem('civic_atlas_demo_assessor', trimmed)
      } catch {
        // ignore storage restriction cleanly
      }
    }
    window.setTimeout(() => {
      navigate(destination)
    }, 180)
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      {/* Left Electric Violet Editorial Showcase */}
      <section
        ref={leftStageRef}
        className="relative flex flex-col justify-between overflow-hidden bg-electric-violet bg-cadastral-grid p-6 text-pure-white sm:p-8 lg:p-12"
      >
        <div className="login-hero-reveal flex items-center justify-between gap-4">
          <div>
            <Link to="/" aria-label="CIVIC ATLAS Welcome Page">
              <CivicAtlasLogo variant="on-violet" />
            </Link>
            <p className="mt-1.5 text-sm text-soft-lavender">
              Smarter cities. Clearer decisions.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-pure-white lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Welcome
          </Link>
        </div>

        {/* Full Sculpture on Desktop, Compact Editorial Visual on Mobile */}
        <div className="my-4 flex items-center justify-center lg:my-10">
          <div className="login-sculpture-wrap w-full max-w-[230px] sm:max-w-[300px] lg:max-w-[420px]">
            <LoginIsometricSculpture className="h-auto w-full" />
          </div>
        </div>

        <div className="login-hero-reveal flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-soft-lavender/85">
          <span>Conceptual municipal architecture illustration</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-bold text-pure-white">
            <span className="h-2 w-2 rounded-full bg-solar-orange" />
            DEMO.READY
          </span>
        </div>
      </section>

      {/* Right Demo Workspace Access Panel */}
      <section className="flex flex-col justify-between bg-pure-white p-6 sm:p-8 lg:p-12">
        <div className="hidden justify-end lg:flex">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-violet transition-colors hover:text-deep-violet-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Welcome</span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6 py-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-hyper-indigo/25 bg-soft-lavender/50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-deep-violet-ink">
              LOCAL WORKSPACE SESSION
            </span>
            <h1 className="mt-3 font-brand text-3xl font-bold tracking-tight text-deep-violet-ink">
              Demo Workspace Access
            </h1>
            <p className="mt-1.5 text-sm text-slate-violet">
              Open the integrated CIVIC ATLAS geospatial workspace and Member 2 tax audit queue.
            </p>
          </div>

          <Alert className="border-hyper-indigo/25 bg-frost-grey text-deep-violet-ink">
            <Info className="h-4 w-4 text-hyper-indigo" />
            <AlertTitle className="text-xs font-bold uppercase tracking-wider text-hyper-indigo">
              Demonstration Access Disclosure
            </AlertTitle>
            <AlertDescription className="text-xs leading-relaxed text-slate-violet">
              Production password authentication is intentionally disabled in this local evaluation build. No hardcoded secrets or credentials are used or stored.
            </AlertDescription>
          </Alert>

          {error && (
            <Alert
              id="assessor-label-error"
              className="border-status-flagged/35 bg-status-flagged-bg text-status-flagged-ink"
            >
              <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="assessor-label"
                className="block text-sm font-semibold text-deep-violet-ink"
              >
                Assessor Display Label
              </label>
              <Input
                id="assessor-label"
                name="assessorLabel"
                value={assessorLabel}
                onChange={(e) => {
                  setAssessorLabel(e.target.value)
                  if (error) setError(null)
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'assessor-label-error' : undefined}
                placeholder="e.g. Municipal Assessor · Ward Audit Team"
                className="h-11 border-whisper-lavender bg-frost-grey/60 text-sm"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-deep-violet-ink">
                Starting Workspace Module
              </span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Starting Workspace Module">
                {DESTINATION_MODULES.map(({ path, label, Icon }) => {
                  const active = destination === path
                  return (
                    <button
                      key={path}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setDestination(path)}
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                        active
                          ? 'border-electric-violet bg-soft-lavender/45 text-deep-violet-ink shadow-xs'
                          : 'border-whisper-lavender bg-pure-white text-slate-violet hover:bg-frost-grey'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-electric-violet' : 'text-muted-mist'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs text-slate-violet">
              <input
                type="checkbox"
                checked={rememberLabel}
                onChange={(e) => setRememberLabel(e.target.checked)}
                className="h-4 w-4 rounded border-whisper-lavender accent-electric-violet"
              />
              <span>Remember assessor label for this browser tab session</span>
            </label>

            <div className="space-y-2.5 pt-1">
              <Button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-xl bg-electric-violet font-semibold text-pure-white shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-hyper-indigo active:scale-[0.985]"
              >
                <span>
                  {submitting ? 'Opening Workspace...' : 'Enter Demo Workspace'}
                </span>
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/app/gis')}
                className="min-h-[44px] w-full rounded-xl border-whisper-lavender text-xs font-semibold text-deep-violet-ink hover:bg-frost-grey"
              >
                Skip Directly to GIS Intelligence Map
              </Button>
            </div>
          </form>
        </div>

        <p className="text-center font-mono text-[11px] text-muted-mist">
          Demo Workspace Access · Local SQLite Demonstration Roll (500 Properties)
        </p>
      </section>
    </div>
  )
}
