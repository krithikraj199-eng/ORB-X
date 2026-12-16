import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FilePenLine,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  AuditPriorityBadge,
  AuditStatusBadge,
  VerificationBadge,
} from '@/components/common/AuditStatusBadge'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { usePreferences } from '@/hooks/usePreferences'
import {
  formatInr,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import {
  buildAuditExportUrl,
  fetchAuditResults,
  fetchDashboardSummary,
  updateAuditVerification,
} from '@/services/api'
import type {
  AuditResultsResponse,
  DashboardSummaryResponse,
  PropertySummary,
  VerificationStatus,
} from '@/types/property'

const VERIFICATION_OPTIONS: VerificationStatus[] = [
  'Unreviewed',
  'Verified',
  'Disputed',
  'Resolved',
]

export function AuditCentrePage() {
  const { user } = useAuth()
  const canVerifyFindings = user?.role === 'Administrator' || user?.role === 'Municipal Assessor'
  const { preferences } = usePreferences()
  const [searchParams] = useSearchParams()

  const [data, setData] = useState<AuditResultsResponse | null>(null)
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState(() => searchParams.get('search') ?? '')
  const [ward, setWard] = useState(() => searchParams.get('ward') ?? 'all')
  const [auditStatus, setAuditStatus] = useState(
    () => searchParams.get('audit_status') ?? 'all'
  )
  const [auditPriority, setAuditPriority] = useState(
    () => searchParams.get('audit_priority') ?? 'all'
  )
  const [verificationFilter, setVerificationFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [activeRow, setActiveRow] = useState<PropertySummary | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [nextVerification, setNextVerification] = useState<VerificationStatus>('Verified')
  const [assessorNotes, setAssessorNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const loadAudits = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [auditRes, dashRes] = await Promise.all([
        fetchAuditResults({
          search: search || undefined,
          ward,
          audit_status: auditStatus,
          audit_priority: auditPriority,
          verification_status: verificationFilter,
          page,
          page_size: 10,
        }),
        fetchDashboardSummary(),
      ])
      setData(auditRes)
      setSummary(dashRes)
    } catch {
      setError('Unable to load audit findings from FastAPI (/api/audit/results).')
    } finally {
      setLoading(false)
    }
  }, [search, ward, auditStatus, auditPriority, verificationFilter, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAudits()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadAudits])

  const openVerificationDrawer = (row: PropertySummary) => {
    setActiveRow(row)
    setNextVerification(
      row.verification_status === 'Unreviewed' ? 'Verified' : row.verification_status
    )
    setAssessorNotes(row.assessor_notes ?? '')
    setDrawerOpen(true)
  }

  const handleSaveVerification = async () => {
    if (!activeRow || activeRow.audit_id === null) return
    setSaving(true)
    try {
      await updateAuditVerification(activeRow.audit_id, {
        verification_status: nextVerification,
        assessor_notes: assessorNotes.trim() || null,
        verified_by: preferences.assessorLabel || 'Municipal Assessor',
      })
      setDrawerOpen(false)
      await loadAudits()
    } catch {
      setError('Failed to save human verification update.')
    } finally {
      setSaving(false)
    }
  }

  const exportUrl = buildAuditExportUrl({
    search: search || undefined,
    ward,
    audit_status: auditStatus,
    audit_priority: auditPriority,
    verification_status: verificationFilter,
  })

  const cellPad = preferences.compactDensity ? 'py-2' : 'py-3'

  return (
    <AppShell
      title="Audit Intelligence Centre"
      subtitle="Distinguish automated Member 2 discrepancy flags from separate human assessor verification."
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
          >
            <a href={exportUrl} download>
              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Export Audit Report
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadAudits()}
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {error && (
        <Alert variant="destructive" className="mb-5">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Audit Queue Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Engine Status Counts + Potential Tax Strip */}
      {data && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(['Under-assessed', 'Over-assessed', 'Missing data', 'Matched'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setAuditStatus((prev) => (prev === status ? 'all' : status))
                setPage(1)
              }}
              className={`rounded-2xl border p-4 text-left transition-all ${
                auditStatus === status
                  ? 'border-electric-violet bg-soft-lavender/40 shadow-xs'
                  : 'border-whisper-lavender bg-pure-white hover:bg-frost-grey/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <AuditStatusBadge status={status} />
                <span className="font-brand text-2xl font-bold text-deep-violet-ink">
                  {data.status_counts[status] ?? 0}
                </span>
              </div>
              <div className="mt-2 font-mono text-[11px] text-slate-violet">
                {status === 'Under-assessed' && summary
                  ? `Potential Add. Tax: ${formatInr(summary.potential_additional_tax, 0)}`
                  : status === 'Matched'
                    ? 'Within ±5% tolerance'
                    : status === 'Missing data'
                      ? 'Needs data verification'
                      : 'Recorded > Estimated'}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Ward-Wise Audit Analysis + Filters Row (Stitch audit-intelligence-centre.png) */}
      <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
        {summary && (
          <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-7">
            <CardHeader className="pb-2">
              <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                Ward-Wise Audit Discrepancy Analysis
              </CardTitle>
              <p className="text-xs text-slate-violet">
                Under-assessed vs Over-assessed flags per municipal ward (click bar to filter queue)
              </p>
            </CardHeader>
            <CardContent className="pt-1">
              <div className="h-[220px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.ward_breakdown}
                    margin={{ top: 6, right: 8, left: 0, bottom: 2 }}
                    onClick={(state) => {
                      const label = state?.activeLabel
                      if (label) {
                        setWard(String(label))
                        setPage(1)
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E2F0" vertical={false} />
                    <XAxis
                      dataKey="ward_no"
                      tickFormatter={(v) => `W${v}`}
                      tick={{ fontSize: 10, fill: '#4E4766' }}
                    />
                    <YAxis tick={{ fontSize: 10, fill: '#4E4766' }} width={32} />
                    <Tooltip labelFormatter={(l) => `Ward ${l}`} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      isAnimationActive={!preferences.reduceMotion}
                      dataKey="under_assessed"
                      name="Under-assessed"
                      fill="#E11D48"
                      radius={[3, 3, 0, 0]}
                      className="cursor-pointer"
                    />
                    <Bar
                      isAnimationActive={!preferences.reduceMotion}
                      dataKey="over_assessed"
                      name="Over-assessed"
                      fill="#D97706"
                      radius={[3, 3, 0, 0]}
                      className="cursor-pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
              Queue Filters
            </CardTitle>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setWard('all')
                setAuditStatus('all')
                setAuditPriority('all')
                setVerificationFilter('all')
                setPage(1)
              }}
              className="font-mono text-xs font-bold text-hyper-indigo hover:underline"
            >
              Reset
            </button>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-mist"
                aria-hidden="true"
              />
              <Input
                id="audit-search-input"
                name="audit-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search Property ID, ward, or reason..."
                aria-label="Search audit queue"
                className="h-9 border-whisper-lavender bg-frost-grey/60 pl-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Select
                value={ward}
                onValueChange={(v) => {
                  setWard(v)
                  setPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by ward" className="h-9 w-full border-whisper-lavender text-xs">
                  <SelectValue placeholder="All Wards" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Wards</SelectItem>
                  {(summary?.ward_breakdown ?? []).map((w) => (
                    <SelectItem key={w.ward_no} value={String(w.ward_no)}>
                      Ward {w.ward_no}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={auditPriority}
                onValueChange={(v) => {
                  setAuditPriority(v)
                  setPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by priority" className="h-9 w-full border-whisper-lavender text-xs">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Needs Verification">Needs Verification</SelectItem>
                  <SelectItem value="None">None</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Select
                value={auditStatus}
                onValueChange={(v) => {
                  setAuditStatus(v)
                  setPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by engine status" className="h-9 w-full border-whisper-lavender text-xs">
                  <SelectValue placeholder="All Engine Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Engine Statuses</SelectItem>
                  <SelectItem value="Under-assessed">Under-assessed</SelectItem>
                  <SelectItem value="Over-assessed">Over-assessed</SelectItem>
                  <SelectItem value="Missing data">Missing data</SelectItem>
                  <SelectItem value="Matched">Matched</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={verificationFilter}
                onValueChange={(v) => {
                  setVerificationFilter(v)
                  setPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by human verification" className="h-9 w-full border-whisper-lavender text-xs">
                  <SelectValue placeholder="All Reviews" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Human Reviews</SelectItem>
                  {VERIFICATION_OPTIONS.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Queue Table */}
      <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-whisper-lavender px-5 py-3 text-xs text-slate-violet">
          <span>
            Engine findings: <strong>{data?.total ?? 0}</strong> records ·{' '}
            {data?.verification_counts.Verified ?? 0} human verified
          </span>
          <span className="font-mono text-[11px] font-bold text-hyper-indigo">
            Engine audit_status &amp; human verification remain strictly decoupled
          </span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-frost-grey/70">
                <TableHead className="px-4 py-3 font-mono text-[11px]">Property</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Engine Audit Status</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Priority</TableHead>
                <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Recorded / Est.</TableHead>
                <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Difference</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Engine Reason</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Human Review</TableHead>
                <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading &&
                Array.from({ length: 8 }).map((_, idx) => (
                  <TableRow key={idx}>
                    {Array.from({ length: 8 }).map((__, cIdx) => (
                      <TableCell key={cIdx} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}

              {!loading && data?.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-slate-violet">
                    No audit findings match your filters.
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                data?.items.map((row) => (
                  <TableRow key={row.property_id} className="hover:bg-soft-lavender/15">
                    <TableCell className={`px-4 ${cellPad} font-mono text-xs font-bold text-electric-violet`}>
                      <div>{row.property_id}</div>
                      <div className="text-[11px] font-normal text-slate-violet">
                        Ward {row.ward_no ?? '—'} · {row.property_type}
                      </div>
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad}`}>
                      <AuditStatusBadge status={row.audit_status} />
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad}`}>
                      <AuditPriorityBadge priority={row.audit_priority} />
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad} text-right font-mono text-xs tabular-nums`}>
                      <div>{formatInr(row.recorded_tax)}</div>
                      <div className="font-semibold text-hyper-indigo">
                        {formatInr(row.estimated_tax)}
                      </div>
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad} text-right font-mono text-xs font-bold tabular-nums`}>
                      <div>{formatSignedInr(row.tax_difference)}</div>
                      <div className="text-[11px] font-normal text-slate-violet">
                        {formatPct(row.discrepancy_percentage, true)}
                      </div>
                    </TableCell>
                    <TableCell className={`max-w-[240px] px-4 ${cellPad} text-xs text-slate-violet`}>
                      {row.audit_reason}
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad}`}>
                      <VerificationBadge status={row.verification_status} />
                    </TableCell>
                    <TableCell className={`px-4 ${cellPad} text-right`}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openVerificationDrawer(row)}
                        className="h-8 border-whisper-lavender text-xs font-semibold"
                      >
                        <FilePenLine className="mr-1 h-3.5 w-3.5" />
                        {canVerifyFindings ? 'Verify' : 'Inspect'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-whisper-lavender px-5 py-3 text-xs">
            <span className="font-mono text-slate-violet">
              Page {data.page} of {data.total_pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Human Verification Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full overflow-y-auto border-whisper-lavender bg-pure-white sm:max-w-md">
          <SheetHeader className="border-b border-whisper-lavender pb-4">
            <SheetTitle className="font-brand text-xl font-bold text-deep-violet-ink">
              Assessor Verification · {activeRow?.property_id}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-violet">
              Record field verification status and inspection notes without altering Member 2&apos;s automated audit finding.
            </SheetDescription>
          </SheetHeader>

          {activeRow && (
            <div className="space-y-4 p-4 text-xs">
              <div className="rounded-xl border border-whisper-lavender bg-frost-grey/70 p-3.5 space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase text-slate-violet">
                  Automated Engine Finding (Read-only)
                </div>
                <div className="flex flex-wrap gap-2">
                  <AuditStatusBadge status={activeRow.audit_status} />
                  <AuditPriorityBadge priority={activeRow.audit_priority} />
                </div>
                <p className="text-deep-violet-ink">{activeRow.audit_reason}</p>
              </div>

              <div>
                <label
                  htmlFor="human-verification-status"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase text-deep-violet-ink"
                >
                  Human Verification Status
                </label>
                <Select
                  disabled={!canVerifyFindings}
                  value={nextVerification}
                  onValueChange={(v) => setNextVerification(v as VerificationStatus)}
                >
                  <SelectTrigger id="human-verification-status" className="h-10 w-full border-whisper-lavender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VERIFICATION_OPTIONS.map((v) => (
                      <SelectItem key={v} value={v}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  htmlFor="assessor-notes-input"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase text-deep-violet-ink"
                >
                  Assessor Field Notes
                </label>
                <textarea
                  id="assessor-notes-input"
                  rows={4}
                  disabled={!canVerifyFindings}
                  value={assessorNotes}
                  onChange={(e) => setAssessorNotes(e.target.value)}
                  placeholder="Enter physical inspection remarks, built-up measurement notes, or appeal context..."
                  className="w-full rounded-xl border border-whisper-lavender bg-pure-white p-3 text-xs text-deep-violet-ink focus:border-hyper-indigo focus:outline-none disabled:bg-frost-grey disabled:text-slate-violet"
                />
              </div>

              {canVerifyFindings ? (
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveVerification()}
                  className="w-full bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  {saving ? 'Saving Verification...' : 'Save Human Verification'}
                </Button>
              ) : (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-900">
                  Read-only access: your role (<strong>{user?.role}</strong>) can inspect and export audit findings but cannot modify verification decisions.
                </div>
              )}

              {activeRow.gis_valid && (
                <Button
                  asChild
                  variant="outline"
                  className="w-full border-whisper-lavender text-deep-violet-ink"
                >
                  <Link
                    to={`/app/gis?property=${encodeURIComponent(activeRow.property_id)}`}
                  >
                    <MapPin className="mr-1.5 h-3.5 w-3.5" />
                    Locate Parcel on GIS Map
                  </Link>
                </Button>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  )
}
