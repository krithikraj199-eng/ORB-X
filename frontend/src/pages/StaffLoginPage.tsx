import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import gsap from 'gsap'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  LayoutDashboard,
  LockKeyhole,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { LoginIsometricSculpture } from '@/components/artwork/LoginIsometricSculpture'
import { OrbXLogo } from '@/components/brand/OrbXLogo'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'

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
  const [searchParams] = useSearchParams()
  const { user, loading: authLoading, login, clearExpiredFlag } = useAuth()
  const leftStageRef = useRef<HTMLDivElement | null>(null)

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [destination, setDestination] = useState<string>('/app/overview')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const expiredParam = searchParams.get('expired') === '1'
  const rawNext = searchParams.get('next')
  const isSafeInternalNext =
    Boolean(rawNext) &&
    rawNext!.startsWith('/app/') &&
    !rawNext!.startsWith('//') &&
    !rawNext!.includes('\\') &&
    !rawNext!.includes('://')
  const safeNextTarget = isSafeInternalNext ? rawNext! : destination

  useEffect(() => {
    if (!authLoading && user) {
      navigate(safeNextTarget, { replace: true })
    }
  }, [authLoading, navigate, safeNextTarget, user])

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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmedId = identifier.trim()
    if (!trimmedId) {
      setError('Enter your municipal username or staff email address.')
      return
    }
    if (!password) {
      setError('Enter your account password.')
      return
    }

    setError(null)
    clearExpiredFlag()
    setSubmitting(true)
    try {
      await login(trimmedId, password)
      navigate(safeNextTarget, { replace: true })
    } catch (err) {
      if (isAxiosError(err)) {
        const apiMessage =
          (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message
        if (err.response?.status === 429) {
          setError(
            apiMessage || 'Too many failed login attempts. Wait a few minutes before retrying.'
          )
        } else if (err.response?.status === 401) {
          setError(apiMessage || 'Invalid username/email or password.')
        } else {
          setError(apiMessage || 'Authentication service is unavailable. Verify FastAPI status.')
        }
      } else {
        setError('Unable to complete sign-in. Verify backend connectivity.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      {/* Left Obsidian & Copper Editorial Showcase */}
      <section
        ref={leftStageRef}
        className="relative flex flex-col justify-between overflow-hidden hero-gradient p-6 text-[var(--ca-hero-fg)] sm:p-8 lg:p-12"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cadastral-grid"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--ca-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--ca-grid-line) 1px, transparent 1px)',
          }}
        />
        <div className="login-hero-reveal flex items-center justify-between gap-4">
          <div>
            <Link to="/" aria-label="ORB-X Welcome Page">
              <OrbXLogo variant="on-hero" showTagline />
            </Link>
            <p className="mt-2 text-xs font-medium tracking-wide text-[var(--ca-hero-muted)]">
              Optimized Revenue &amp; Building Exploration · Urban Spatial Intelligence
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-[var(--ca-hero-fg)] lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Welcome
          </Link>
        </div>

        {/* Isometric Architectural Sculpture */}
        <div className="my-4 flex items-center justify-center lg:my-10">
          <div className="login-sculpture-wrap w-full max-w-[230px] sm:max-w-[300px] lg:max-w-[420px]">
            <LoginIsometricSculpture className="h-auto w-full" />
          </div>
        </div>

        <div className="login-hero-reveal flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[var(--ca-hero-muted)]">
          <span>Conceptual municipal architecture illustration</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-bold text-[var(--ca-hero-fg)]">
            <span className="h-2 w-2 rounded-full bg-brand-accent" />
            ORB-X · AUTH
          </span>
        </div>
      </section>

      {/* Right Authenticated Staff Sign-In Panel */}
      <section className="flex flex-col justify-between bg-surface p-6 sm:p-8 lg:p-12">
        <div className="hidden justify-end lg:flex">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Welcome</span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6 py-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-brand-accent-soft px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              <LockKeyhole className="h-3 w-3 text-brand-accent-ink" aria-hidden="true" />
              ARGON2ID · HTTPONLY SESSION
            </span>
            <h1 className="mt-3 font-brand text-3xl font-bold tracking-tight text-ink">
              Municipal Staff Sign In
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Sign in with your provisioned municipal staff credentials to access property rolls, GIS intelligence, and municipal tax audit workflows.
            </p>
          </div>

          {expiredParam && !error && (
            <Alert className="border-amber-300 bg-amber-50 text-amber-950">
              <AlertTitle className="text-xs font-bold uppercase tracking-wider">
                Session Expired
              </AlertTitle>
              <AlertDescription className="text-xs">
                Your server session expired or was signed out. Authenticate again to resume.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert
              id="login-form-error"
              role="alert"
              className="border-status-flagged/35 bg-status-flagged-bg text-status-flagged-ink"
            >
              <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-sm font-semibold text-ink"
              >
                Username or Staff Email
              </label>
              <Input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value)
                  if (error) setError(null)
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-form-error' : undefined}
                placeholder="username or staff@municipality.gov"
                className="h-11 border-edge bg-canvas/70 text-sm text-ink"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-ink"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError(null)
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-form-error' : undefined}
                  placeholder="Enter staff password"
                  className="h-11 border-edge bg-canvas/70 pr-11 text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-brand-accent-soft hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {!rawNext && (
              <div className="space-y-2 pt-1">
                <span className="block text-sm font-semibold text-ink">
                  Starting Workspace Module
                </span>
                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label="Starting Workspace Module"
                >
                  {DESTINATION_MODULES.map(({ path, label, Icon }) => {
                    const active = destination === path
                    return (
                      <button
                        key={path}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setDestination(path)}
                        className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                          active
                            ? 'border-brand-accent bg-brand-accent-soft text-ink shadow-xs'
                            : 'border-edge bg-surface text-ink-muted hover:bg-canvas'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-brand-accent-ink' : 'text-ink-muted'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-xl bg-brand-accent font-semibold text-brand-accent-fg shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-90 active:scale-[0.985]"
              >
                <span>{submitting ? 'Authenticating Session...' : 'Sign In to Workspace'}</span>
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>

          <p className="rounded-xl border border-edge bg-canvas/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-muted">
            Public self-registration is disabled. Initial administrator accounts are provisioned locally via{' '}
            <code className="font-mono font-semibold text-ink">
              python -m app.cli create-admin
            </code>
            .
          </p>
        </div>

        <p className="text-center font-mono text-[11px] text-ink-muted">
          Server-Side RBAC · HttpOnly Session + CSRF Protection
        </p>
      </section>
    </div>
  )
}
