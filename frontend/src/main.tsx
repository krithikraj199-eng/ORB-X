import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'
import App from './App.tsx'
import { readInitialPreferences } from '@/hooks/usePreferences'
import { applyThemeToDocument } from '@/lib/themes'

// Apply persisted theme tokens synchronously prior to React mount (CSP-safe, zero FOUC)
applyThemeToDocument(readInitialPreferences().theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
