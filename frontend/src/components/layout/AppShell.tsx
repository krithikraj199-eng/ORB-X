import { useState, type ReactNode } from 'react'
import {
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import { NavLink, Link, useNavigate } from 'react-router-dom'

import { CivicAtlasLogo } from '@/components/brand/CivicAtlasLogo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/hooks/useAuth'
import { useHealth } from '@/hooks/useHealth'
import { usePreferences } from '@/hooks/usePreferences'
import { cn } from '@/lib/utils'
import type { StaffRole } from '@/types/property'

interface NavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
  badge?: string
  roles?: StaffRole[]
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Overview', to: '/app/overview', icon: LayoutDashboard },
  { label: 'GIS Workspace', to: '/app/gis', icon: MapIcon },
  { label: 'Property Records', to: '/app/properties', icon: Building2 },
  { label: 'Tax Assessment', to: '/app/assessments', icon: Calculator },
  { label: 'Audit Centre', to: '/app/audit', icon: ShieldCheck },
  { label: 'Data Management', to: '/app/data', icon: Database, roles: ['Administrator'] },
]

interface AppShellProps {
  title: string
  subtitle?: string
  headerActions?: ReactNode
  children: ReactNode
  defaultCollapsed?: boolean
  fullBleed?: boolean
}

export function AppShell({
  title,
  subtitle,
  headerActions,
  children,
  defaultCollapsed,
  fullBleed = false,
}: AppShellProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { preferences } = usePreferences()
  const [collapsed, setCollapsed] = useState(
    defaultCollapsed ?? preferences.defaultSidebarCollapsed
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const { health, loading: healthLoading, error: healthError } = useHealth()
  const displayName = user?.full_name || preferences.assessorLabel
  const roleLabel = user?.role ?? 'Staff Session'
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'MA'

  const visibleNav = PRIMARY_NAV.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  )

  const handleSignOut = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Primary Sidebar Navigation" className="flex flex-col gap-1 px-3">
      {visibleNav.map((item) => {
        const Icon = item.icon
        const link = (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-[var(--ca-sidebar-active)] text-[var(--ca-sidebar-fg)] font-semibold shadow-xs ring-1 ring-[var(--ca-brand-accent)]/40'
                  : 'text-[var(--ca-sidebar-muted)] hover:bg-white/10 hover:text-[var(--ca-sidebar-fg)]',
                isCollapsed && 'justify-center px-0'
              )
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
            {!isCollapsed && item.badge && (
              <span className="ml-auto rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ca-brand-highlight)]">
                {item.badge}
              </span>
            )}
          </NavLink>
        )

        if (isCollapsed) {
          return (
            <Tooltip key={item.to}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          )
        }
        return link
      })}
    </nav>
  )

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh w-full bg-canvas text-ink">
      {/* Desktop Obsidian / Branded Navigation Rail */}
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col justify-between border-r border-[var(--ca-sidebar-border)] bg-[var(--ca-sidebar-bg)] text-[var(--ca-sidebar-fg)] transition-[width] duration-200 md:flex',
          collapsed ? 'w-[72px]' : 'w-60'
        )}
      >
        <div className="flex flex-col">
          <div
            className={cn(
              'flex items-center justify-between px-4 py-5',
              collapsed && 'flex-col gap-3 px-2'
            )}
          >
            <Link to="/" aria-label="CIVIC ATLAS Welcome Page">
              <CivicAtlasLogo variant="on-indigo" compact={collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-[var(--ca-sidebar-fg)] transition-colors hover:bg-white/20"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
          {renderNavLinks(collapsed)}
        </div>

        <div className="flex flex-col gap-2 border-t border-white/15 p-3">
          <NavLink
            to="/app/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--ca-sidebar-active)] text-[var(--ca-sidebar-fg)] font-semibold'
                  : 'text-[var(--ca-sidebar-muted)] hover:bg-white/10 hover:text-[var(--ca-sidebar-fg)]',
                collapsed && 'justify-center px-0'
              )
            }
          >
            <Settings className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {!collapsed && <span>Settings</span>}
          </NavLink>

          <div
            className={cn(
              'flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5',
              collapsed && 'justify-center px-1.5'
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent font-mono text-xs font-bold text-brand-accent-fg ring-1 ring-white/30">
              {initials}
            </span>
            {!collapsed && (
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-xs font-semibold text-[var(--ca-sidebar-fg)]">
                  {displayName}
                </span>
                <span className="truncate font-mono text-[10px] text-[var(--ca-sidebar-muted)]">
                  {roleLabel}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label="Sign Out"
            className={cn(
              'flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--ca-sidebar-muted)] transition-colors hover:bg-white/15 hover:text-[var(--ca-sidebar-fg)]',
              collapsed && 'justify-center px-0'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-edge bg-surface/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Nav Drawer Trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                  className="md:hidden h-10 w-10 border-edge"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 border-none bg-[var(--ca-sidebar-bg)] p-0 text-[var(--ca-sidebar-fg)]">
                <SheetHeader className="border-b border-white/15 px-5 py-4 text-left">
                  <SheetTitle className="text-[var(--ca-sidebar-fg)]">
                    <CivicAtlasLogo variant="on-sidebar" />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex h-[calc(100%-70px)] flex-col justify-between py-4">
                  {renderNavLinks(false, () => setMobileOpen(false))}
                  <div className="space-y-2 border-t border-white/15 px-3 pt-3">
                    <NavLink
                      to="/app/settings"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ca-sidebar-muted)] hover:bg-white/10 hover:text-[var(--ca-sidebar-fg)]"
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                      <span>Settings</span>
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false)
                        void handleSignOut()
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[var(--ca-sidebar-muted)] hover:bg-white/15 hover:text-[var(--ca-sidebar-fg)]"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign Out ({roleLabel})</span>
                    </button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-brand text-lg font-bold tracking-tight text-ink sm:text-xl">
                  {title}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-brand-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
                  {health?.is_demonstration_data === false
                    ? 'Uploaded Municipal CSV'
                    : 'Synthetic Municipal Roll · 2026'}
                </span>
              </div>
              {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live API Health Indicator */}
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold',
                healthLoading
                  ? 'border-edge bg-canvas text-ink-muted'
                  : healthError
                    ? 'border-status-flagged/30 bg-status-flagged-bg text-status-flagged-ink'
                    : 'border-status-verified/30 bg-status-verified-bg text-status-verified-ink'
              )}
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  healthLoading
                    ? 'bg-ink-muted'
                    : healthError
                      ? 'bg-status-flagged'
                      : 'bg-status-verified'
                )}
              />
              {healthLoading
                ? 'API: Checking...'
                : healthError
                  ? 'API: Offline'
                  : `API: OK (${health?.property_count ?? 0} parcels)`}
            </span>
            {headerActions}
          </div>
        </header>

        <main
          className={cn(
            'mx-auto w-full flex-1',
            fullBleed ? 'max-w-none p-0' : 'max-w-[1600px] p-4 sm:p-6'
          )}
        >
          {children}
        </main>
      </div>
    </div>
    </TooltipProvider>
  )
}
