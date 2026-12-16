import { Suspense, lazy, type ReactNode } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { AuthProvider } from '@/hooks/AuthProvider'
import { PreferencesProvider } from '@/hooks/PreferencesProvider'
import { useAuth } from '@/hooks/useAuth'
import { usePreferences } from '@/hooks/usePreferences'
import type { StaffRole } from '@/types/property'

const WelcomePage = lazy(() =>
  import('@/pages/WelcomePage').then((m) => ({ default: m.WelcomePage }))
)
const StaffLoginPage = lazy(() =>
  import('@/pages/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage }))
)
const OverviewDashboardPage = lazy(() =>
  import('@/pages/OverviewDashboardPage').then((m) => ({
    default: m.OverviewDashboardPage,
  }))
)
const GISWorkspacePage = lazy(() =>
  import('@/pages/GISWorkspacePage').then((m) => ({
    default: m.GISWorkspacePage,
  }))
)
const PropertyRecordsPage = lazy(() =>
  import('@/pages/PropertyRecordsPage').then((m) => ({
    default: m.PropertyRecordsPage,
  }))
)
const TaxAssessmentStudioPage = lazy(() =>
  import('@/pages/TaxAssessmentStudioPage').then((m) => ({
    default: m.TaxAssessmentStudioPage,
  }))
)
const AuditCentrePage = lazy(() =>
  import('@/pages/AuditCentrePage').then((m) => ({ default: m.AuditCentrePage }))
)
const DataManagementPage = lazy(() =>
  import('@/pages/DataManagementPage').then((m) => ({
    default: m.DataManagementPage,
  }))
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh items-center justify-center bg-frost-grey px-6"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-whisper-lavender bg-pure-white px-8 py-6 shadow-xs">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-soft-lavender border-t-electric-violet" />
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-violet">
          Loading Civic Atlas Module...
        </p>
      </div>
    </div>
  )
}

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode
  allowedRoles?: StaffRole[]
}) {
  const { user, loading, sessionExpired, justLoggedOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return <RouteLoadingFallback />
  }

  if (!user) {
    if (justLoggedOut) {
      return <Navigate to="/login" replace />
    }
    const nextPath = `${location.pathname}${location.search}`
    const query = new URLSearchParams({ next: nextPath })
    if (sessionExpired) query.set('expired', '1')
    return <Navigate to={`/login?${query.toString()}`} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-frost-grey px-6">
        <div className="max-w-md space-y-4 rounded-3xl border border-whisper-lavender bg-pure-white p-8 text-center shadow-sm">
          <div className="mx-auto inline-flex rounded-full bg-status-flagged-bg px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-status-flagged-ink">
            HTTP 403 · ROLE RESTRICTED
          </div>
          <h1 className="font-brand text-2xl font-bold text-deep-violet-ink">
            Insufficient Role Permissions
          </h1>
          <p className="text-sm text-slate-violet">
            Your signed-in role (<strong>{user.role}</strong>) does not have permission to open this operational module. Required role: <strong>{allowedRoles.join(' or ')}</strong>.
          </p>
          <div className="pt-2">
            <Link
              to="/app/overview"
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-electric-violet px-5 text-sm font-semibold text-pure-white transition-colors hover:bg-hyper-indigo"
            >
              Return to Overview Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

function AppRoutes() {
  const { preferences } = usePreferences()
  return (
    <MotionConfig reducedMotion={preferences.reduceMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/login" element={<StaffLoginPage />} />
            <Route
              path="/app/overview"
              element={
                <ProtectedRoute>
                  <OverviewDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/gis"
              element={
                <ProtectedRoute>
                  <GISWorkspacePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/properties"
              element={
                <ProtectedRoute>
                  <PropertyRecordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/assessments"
              element={
                <ProtectedRoute>
                  <TaxAssessmentStudioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/audit"
              element={
                <ProtectedRoute>
                  <AuditCentrePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/data"
              element={
                <ProtectedRoute allowedRoles={['Administrator']}>
                  <DataManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  )
}

export function App() {
  return (
    <LazyMotion features={domAnimation}>
      <AuthProvider>
        <PreferencesProvider>
          <AppRoutes />
        </PreferencesProvider>
      </AuthProvider>
    </LazyMotion>
  )
}

export default App
