import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { TooltipProvider } from '@/components/ui/tooltip'
import { AuditCentrePage } from '@/pages/AuditCentrePage'
import { DataManagementPage } from '@/pages/DataManagementPage'
import { GISWorkspacePage } from '@/pages/GISWorkspacePage'
import { OverviewDashboardPage } from '@/pages/OverviewDashboardPage'
import { PropertyRecordsPage } from '@/pages/PropertyRecordsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StaffLoginPage } from '@/pages/StaffLoginPage'
import { TaxAssessmentStudioPage } from '@/pages/TaxAssessmentStudioPage'
import { WelcomePage } from '@/pages/WelcomePage'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <BrowserRouter>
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
        </BrowserRouter>
      </TooltipProvider>
    </MotionConfig>
  )
}

export default App
