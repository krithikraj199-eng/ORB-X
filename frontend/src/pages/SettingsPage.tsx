import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import {
  Activity,
  CheckCircle2,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Sliders,
  User,
  UserPlus,
  Users,
} from 'lucide-react'

import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import { useHealth } from '@/hooks/useHealth'
import { usePreferences } from '@/hooks/usePreferences'
import {
  changeOwnPassword,
  createStaffUser,
  fetchActivityLogs,
  fetchStaffUsers,
  updateStaffUser,
} from '@/services/api'
import type { ActivityLogEntry, StaffRole, StaffUserSummary } from '@/types/property'

const STAFF_ROLES: StaffRole[] = ['Administrator', 'Municipal Assessor', 'Auditor / Viewer']

export function SettingsPage() {
  const { user } = useAuth()
  const { health } = useHealth()
  const { preferences, updatePreferences, resetPreferences } = usePreferences()
  const isAdmin = user?.role === 'Administrator'

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const [pwBusy, setPwBusy] = useState(false)

  // Admin Governance State
  const [staffUsers, setStaffUsers] = useState<StaffUserSummary[]>([])
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([])
  const [adminError, setAdminError] = useState<string | null>(null)
  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newFullName, setNewFullName] = useState('')
  const [newRole, setNewRole] = useState<StaffRole>('Municipal Assessor')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [creatingUser, setCreatingUser] = useState(false)

  const loadAdminGovernance = useCallback(async () => {
    if (!isAdmin) return
    try {
      const [usersRes, logsRes] = await Promise.all([
        fetchStaffUsers(),
        fetchActivityLogs({ page: 1, page_size: 20 }),
      ])
      setStaffUsers(usersRes.items)
      setActivityLogs(logsRes.items)
      setAdminError(null)
    } catch {
      setAdminError('Unable to load administrator staff directory and activity log.')
    }
  }, [isAdmin])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active && isAdmin) void loadAdminGovernance()
    })
    return () => {
      active = false
    }
  }, [isAdmin, loadAdminGovernance])

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault()
    if (!currentPassword || newPassword.length < 10) {
      setPwFeedback({
        ok: false,
        msg: 'Enter your current password and a new password of at least 10 characters.',
      })
      return
    }
    setPwBusy(true)
    setPwFeedback(null)
    try {
      const res = await changeOwnPassword(currentPassword, newPassword)
      setPwFeedback({ ok: true, msg: res.message })
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      const msg = isAxiosError(err)
        ? ((err.response?.data as { error?: { message?: string } } | undefined)?.error?.message ??
          'Unable to update password.')
        : 'Unable to update password.'
      setPwFeedback({ ok: false, msg })
    } finally {
      setPwBusy(false)
    }
  }

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault()
    setCreatingUser(true)
    setAdminError(null)
    try {
      await createStaffUser({
        username: newUsername,
        email: newEmail,
        full_name: newFullName,
        role: newRole,
        password: newUserPassword,
      })
      setNewUsername('')
      setNewEmail('')
      setNewFullName('')
      setNewUserPassword('')
      await loadAdminGovernance()
    } catch (err) {
      const msg = isAxiosError(err)
        ? ((err.response?.data as { error?: { message?: string } } | undefined)?.error?.message ??
          'Failed to create staff user.')
        : 'Failed to create staff user.'
      setAdminError(msg)
    } finally {
      setCreatingUser(false)
    }
  }

  const handleToggleUserActive = async (target: StaffUserSummary) => {
    try {
      await updateStaffUser(target.id, { is_active: !target.is_active })
      await loadAdminGovernance()
    } catch (err) {
      const msg = isAxiosError(err)
        ? ((err.response?.data as { error?: { message?: string } } | undefined)?.error?.message ??
          'Unable to update account status.')
        : 'Unable to update account status.'
      setAdminError(msg)
    }
  }

  return (
    <AppShell
      title="Settings & Profile"
      subtitle="Authenticated staff account, Argon2id password controls, accessibility preferences, and RBAC administration."
      headerActions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => resetPreferences()}
          className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Reset UI Preferences
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Authenticated Profile & Password Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <User className="h-4 w-4 text-hyper-indigo" />
              Authenticated Staff Session
            </CardTitle>
            <span className="rounded-full bg-soft-lavender/60 px-2.5 py-0.5 font-mono text-[10px] font-bold text-electric-violet">
              {user?.role ?? 'Staff'}
            </span>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3.5">
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-violet">Full Name</div>
                <div className="font-semibold text-deep-violet-ink">{user?.full_name}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-violet">Username</div>
                <div className="font-mono font-bold text-deep-violet-ink">{user?.username}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-violet">Staff Email</div>
                <div className="truncate text-deep-violet-ink">{user?.email}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-violet">Permissions</div>
                <div className="font-mono font-semibold text-hyper-indigo">
                  {user?.permissions.length ?? 0} scopes granted
                </div>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3 border-t border-whisper-lavender pt-3">
              <div className="flex items-center gap-1.5 font-semibold text-deep-violet-ink">
                <KeyRound className="h-3.5 w-3.5 text-hyper-indigo" />
                Update Account Password (Argon2id)
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  type="password"
                  aria-label="Current Password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-9 border-whisper-lavender bg-frost-grey/60 text-xs"
                />
                <Input
                  type="password"
                  aria-label="New Password"
                  placeholder="New password (min 10 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-9 border-whisper-lavender bg-frost-grey/60 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="submit"
                  size="sm"
                  disabled={pwBusy}
                  className="h-9 bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
                >
                  {pwBusy ? 'Updating...' : 'Change Password'}
                </Button>
                {pwFeedback && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      pwFeedback.ok ? 'text-[#0D9488]' : 'text-status-flagged-ink'
                    }`}
                  >
                    {pwFeedback.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {pwFeedback.msg}
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Accessibility & Visual Controls */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <Sliders className="h-4 w-4 text-hyper-indigo" />
              Appearance &amp; Accessibility Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Reduce Motion</div>
                <div className="text-[11px] text-slate-violet">
                  Disables chart transitions, map flyTo animations &amp; Motion springs
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.reduceMotion}
                onChange={(e) => updatePreferences({ reduceMotion: e.target.checked })}
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">High-Contrast Map Markers</div>
                <div className="text-[11px] text-slate-violet">
                  Increases GIS marker radius and Deep Violet Ink outline contrast
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.highContrastMarkers}
                onChange={(e) =>
                  updatePreferences({ highContrastMarkers: e.target.checked })
                }
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Compact Table Row Density</div>
                <div className="text-[11px] text-slate-violet">
                  Tighter row spacing in Property Records and Audit Centre
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.compactDensity}
                onChange={(e) => updatePreferences({ compactDensity: e.target.checked })}
                className="h-4 w-4 accent-electric-violet"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-whisper-lavender p-3 hover:bg-frost-grey/60">
              <div>
                <div className="font-semibold text-deep-violet-ink">Collapsed Sidebar by Default</div>
                <div className="text-[11px] text-slate-violet">
                  Launch operational routes with the compact 72px icon rail
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.defaultSidebarCollapsed}
                onChange={(e) =>
                  updatePreferences({ defaultSidebarCollapsed: e.target.checked })
                }
                className="h-4 w-4 accent-electric-violet"
              />
            </label>
          </CardContent>
        </Card>

        {/* Engine Metadata Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
              <ShieldCheck className="h-4 w-4 text-hyper-indigo" />
              Active Backend &amp; Engine Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Engine Mode</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.assessment_engine_mode ?? 'member2_live'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Engine Version</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.engine_version ?? 'member2-v1.0'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Methodology Version</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.methodology_version ?? '2026.1-tn-demo'}
              </span>
            </div>
            <div className="flex justify-between border-b border-whisper-lavender pb-2">
              <span className="text-slate-violet">Persisted Parcels</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.property_count ?? 0} across {health?.total_wards ?? 20} wards
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-violet">Assessment Year</span>
              <span className="font-mono font-bold text-deep-violet-ink">
                {health?.assessment_year ?? 2026}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Disclosure Card */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader>
            <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
              Security &amp; Dataset Governance Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-slate-violet">
            <p>
              Server sessions use opaque 256-bit tokens hashed with SHA-256 in SQLite alongside HttpOnly, SameSite=Lax cookies and X-CSRF-Token double-submit checks.
            </p>
            <p>
              The default 500-property roll remains demonstration data in the Tamil Nadu region (13.00–13.15°N, 80.15–80.30°E) with zero fabricated parcel polygons.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Administrator-Only Staff Governance & Security Activity Logs */}
      {isAdmin && (
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                <Users className="h-4 w-4 text-hyper-indigo" />
                Staff Account Directory (Administrator)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {adminError && (
                <Alert variant="destructive">
                  <AlertDescription>{adminError}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleCreateUser} className="space-y-2.5 rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3.5">
                <div className="flex items-center gap-1.5 font-semibold text-deep-violet-ink">
                  <UserPlus className="h-3.5 w-3.5 text-hyper-indigo" />
                  Provision Staff Account
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Username"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="h-8 bg-pure-white text-xs"
                  />
                  <Input
                    placeholder="staff@municipality.gov"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-8 bg-pure-white text-xs"
                  />
                  <Input
                    placeholder="Full Name"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="h-8 bg-pure-white text-xs"
                  />
                  <Select value={newRole} onValueChange={(v) => setNewRole(v as StaffRole)}>
                    <SelectTrigger className="h-8 bg-pure-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STAFF_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="password"
                    placeholder="Initial password (min 10 chars)"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    className="h-8 flex-1 bg-pure-white text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={creatingUser}
                    className="h-8 bg-electric-violet text-pure-white hover:bg-hyper-indigo"
                  >
                    {creatingUser ? 'Adding...' : 'Create User'}
                  </Button>
                </div>
              </form>

              <div className="divide-y divide-whisper-lavender rounded-xl border border-whisper-lavender">
                {staffUsers.map((member) => (
                  <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-deep-violet-ink">
                        {member.full_name}{' '}
                        <span className="font-mono text-[11px] text-slate-violet">
                          ({member.username})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-violet">
                        {member.role} · {member.email}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={member.id === user?.id}
                      onClick={() => void handleToggleUserActive(member)}
                      className="h-7 border-whisper-lavender text-[11px]"
                    >
                      {member.is_active ? 'Active · Disable' : 'Disabled · Enable'}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                <Activity className="h-4 w-4 text-hyper-indigo" />
                Recent Security &amp; Operational Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p className="text-[11px] text-slate-violet">
                Lightweight SQLite operational log separated from property tax audit findings (not cryptographically tamper-proof).
              </p>
              <div className="max-h-80 divide-y divide-whisper-lavender overflow-y-auto rounded-xl border border-whisper-lavender">
                {activityLogs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-3 p-2.5">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold text-deep-violet-ink">
                        {log.action}{' '}
                        <span className="font-normal text-slate-violet">by {log.username}</span>
                      </div>
                      {log.detail && (
                        <div className="truncate text-[11px] text-slate-violet">{log.detail}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        log.result === 'success'
                          ? 'bg-status-verified-bg text-status-verified-ink'
                          : 'bg-status-flagged-bg text-status-flagged-ink'
                      }`}
                    >
                      {log.result}
                    </span>
                  </div>
                ))}
                {activityLogs.length === 0 && (
                  <div className="p-4 text-center text-slate-violet">No activity events logged yet.</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  )
}
