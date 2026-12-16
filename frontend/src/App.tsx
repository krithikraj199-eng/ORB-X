import { Suspense, lazy } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { PreferencesProvider } from '@/hooks/PreferencesProvider'
import { usePreferences } from '@/hooks/usePreferences'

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

function AppRoutes() {
  const { preferences } = usePreferences()
  return (
    <MotionConfig reducedMotion={preferences.reduceMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/login" element={<StaffLoginPage />} />
            <Route path="/app/overview" element={<OverviewDashboardPage />} />
            <Route path="/app/gis" element={<GISWorkspacePage />} />
            <Route path="/app/properties" element={<PropertyRecordsPage />} />
            <Route path="/app/assessments" element={<TaxAssessmentStudioPage />} />
            <Route path="/app/audit" element={<AuditCentrePage />} />
            <Route path="/app/data" element={<DataManagementPage />} />
            <Route path="/app/settings" element={<SettingsPage />} />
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
      <PreferencesProvider>
        <AppRoutes />
      </PreferencesProvider>
    </LazyMotion>
  )
}

export default App
