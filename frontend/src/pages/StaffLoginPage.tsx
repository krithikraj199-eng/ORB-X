import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { CivicAtlasLogo } from '@/components/brand/CivicAtlasLogo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function StaffLoginPage() {
  const navigate = useNavigate()
  const [staffId, setStaffId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!staffId.trim() || !password.trim()) {
      setError('Enter any non-empty demo Staff ID and passphrase for the Phase 1 shell preview.')
      return
    }
    setError(null)
    navigate('/app/properties')
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      {/* Left Electric Violet Showcase */}
      <section className="relative flex flex-col justify-between bg-electric-violet bg-cadastral-grid p-8 text-pure-white lg:p-12">
        <div>
          <CivicAtlasLogo variant="on-violet" />
          <p className="mt-2 text-sm text-soft-lavender">Smarter cities. Clearer decisions.</p>
        </div>

        <div className="my-10 flex items-center justify-center">
          <svg
            aria-label="Conceptual municipal architecture illustration"
            className="w-full max-w-sm"
            viewBox="0 0 360 300"
            fill="none"
          >
            <circle cx="180" cy="150" r="126" stroke="#DDD6FE" strokeOpacity="0.25" strokeDasharray="6 6" />
            <polygon points="180,68 290,126 180,184 70,126" fill="rgba(255,255,255,0.1)" stroke="#DDD6FE" strokeOpacity="0.6" />
            <polygon points="145,126 180,108 215,126 180,144" fill="#FFFFFF" />
            <polygon points="145,126 180,144 180,214 145,196" fill="#DDD6FE" />
            <polygon points="180,144 215,126 215,196 180,214" fill="#140E2B" fillOpacity="0.55" />
            <circle cx="180" cy="90" r="9" fill="#FF783E" />
            <circle cx="180" cy="90" r="16" stroke="#FF783E" strokeOpacity="0.45" strokeWidth="2" />
          </svg>
        </div>

        <p className="font-mono text-xs text-soft-lavender/80">
          Conceptual municipal architecture illustration • Phase 1 Shell
        </p>
      </section>

      {/* Right Authentication Form */}
      <section className="flex flex-col justify-between bg-pure-white p-8 lg:p-12">
        <div className="flex justify-end">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-violet transition-colors hover:text-deep-violet-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Welcome</span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md space-y-6">
          <div>
            <h1 className="font-brand text-3xl font-bold tracking-tight text-deep-violet-ink">
              Municipal Staff Sign In
            </h1>
            <p className="mt-1.5 text-sm text-slate-violet">
              Access your GIS workspace and tax audit queue
            </p>
          </div>

          {error && (
            <Alert className="border-status-flagged/30 bg-status-flagged-bg text-status-flagged-ink">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="staff-id" className="text-sm font-semibold text-deep-violet-ink">
                Municipal Email or Staff ID
              </label>
              <Input
                id="staff-id"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                placeholder="e.g. assessor.demo@civic-atlas.local"
                className="h-11 border-whisper-lavender bg-frost-grey/50"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staff-password" className="text-sm font-semibold text-deep-violet-ink">
                Password
              </label>
              <div className="relative">
                <Input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo passphrase"
                  className="h-11 border-whisper-lavender bg-frost-grey/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-violet hover:text-deep-violet-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
            >
              <span>Sign In to Workspace</span>
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/app/properties')}
              className="h-11 w-full rounded-xl border-whisper-lavender text-deep-violet-ink hover:bg-frost-grey"
            >
              Continue to Phase 1 Demo Workspace
            </Button>
          </form>
        </div>

        <p className="text-center font-mono text-xs text-muted-mist">
          Development shell authentication • No plaintext credentials stored in frontend
        </p>
      </section>
    </div>
  )
}
