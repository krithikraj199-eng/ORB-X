import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FilePenLine,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react'

import {
  AuditPriorityBadge,
  AuditStatusBadge,
  VerificationBadge,
} from '@/components/common/AuditStatusBadge'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import {
  formatInr,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import {
  buildAuditExportUrl,
  fetchAuditResults,
  updateAuditVerification,
} from '@/services/api'
import type {
  AuditResultsResponse,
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
  const [data, setData] = useState<AuditResultsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [auditStatus, setAuditStatus] = useState('all')
  const [auditPriority, setAuditPriority] = useState('all')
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
      const res = await fetchAuditResults({
        search: search || undefined,
        audit_status: auditStatus,
        audit_priority: auditPriority,
        verification_status: verificationFilter,
        page,
        page_size: 12,
      })
      setData(res)
    } catch {
      setError('Unable to load audit findings from FastAPI (/api/audit/results).')
    } finally {
      setLoading(false)
    }
  }, [search, auditStatus, auditPriority, verificationFilter, page])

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
        verified_by: 'Municipal Assessor',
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
    audit_status: auditStatus,
    audit_priority: auditPriority,
    verification_status: verificationFilter,
  })

  return (
    <AppShell
      title="Audit Intelligence Centre"
      subtitle="Investigate automated discrepancy flags while tracking separate human assessor verification."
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
              Export Filtered CSV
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

      {/* Engine Status Counts Strip */}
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
              className={`rounded-xl border p-3.5 text-left transition-all ${
                auditStatus === status
                  ? 'border-hyper-indigo bg-soft-lavender/40 shadow-xs'
                  : 'border-whisper-lavender bg-pure-white hover:bg-frost-grey/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <AuditStatusBadge status={status} />
                <span className="font-brand text-xl font-bold text-deep-violet-ink">
                  {data.status_counts[status] ?? 0}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      <Card className="mb-5 border-whisper-lavender bg-pure-white shadow-xs">
        <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
          <div className="relative md:col-span-4">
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
              className="h-10 border-whisper-lavender bg-frost-grey/60 pl-9 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              value={auditStatus}
              onValueChange={(v) => {
                setAuditStatus(v)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by engine status" className="h-10 w-full border-whisper-lavender">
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
          </div>

          <div className="md:col-span-3">
            <Select
              value={auditPriority}
              onValueChange={(v) => {
                setAuditPriority(v)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by priority" className="h-10 w-full border-whisper-lavender">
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

          <div className="md:col-span-2">
            <Select
              value={verificationFilter}
              onValueChange={(v) => {
                setVerificationFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by human verification" className="h-10 w-full border-whisper-lavender">
                <SelectValue placeholder="All Reviews" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reviews</SelectItem>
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

      {/* Queue Table */}
      <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
        <div className="flex items-center justify-between border-b border-whisper-lavender px-5 py-3 text-xs text-slate-violet">
          <span>
            Engine findings: <strong>{data?.total ?? 0}</strong> records ·{' '}
            {data?.verification_counts.Verified ?? 0} human verified
          </span>
          <span className="font-mono text-[11px] font-bold text-hyper-indigo">
            Engine status and human verification remain strictly decoupled
          </span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-frost-grey/70">
                <TableHead className="px-4 py-3 font-mono text-[11px]">Property</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Engine Audit Status</TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px]">Priority</TableHead>
                <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Recorded / Estimated</TableHead>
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
                    <TableCell className="px-4 py-3 font-mono text-xs font-bold text-deep-violet-ink">
                      <div>{row.property_id}</div>
                      <div className="text-[11px] font-normal text-slate-violet">
                        Ward {row.ward_no ?? '—'} · {row.property_type}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <AuditStatusBadge status={row.audit_status} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <AuditPriorityBadge priority={row.audit_priority} />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs">
                      <div>{formatInr(row.recorded_tax)}</div>
                      <div className="font-semibold text-hyper-indigo">
                        {formatInr(row.estimated_tax)}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold">
                      <div>{formatSignedInr(row.tax_difference)}</div>
                      <div className="text-[11px] font-normal text-slate-violet">
                        {formatPct(row.discrepancy_percentage, true)}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px] px-4 py-3 text-xs text-slate-violet">
                      {row.audit_reason}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <VerificationBadge status={row.verification_status} />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openVerificationDrawer(row)}
                        className="h-8 border-whisper-lavender text-xs font-semibold"
                      >
                        <FilePenLine className="mr-1 h-3.5 w-3.5" />
                        Verify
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
        <SheetContent className="w-full border-whisper-lavender bg-pure-white sm:max-w-md">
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
                  value={assessorNotes}
                  onChange={(e) => setAssessorNotes(e.target.value)}
                  placeholder="Enter physical inspection remarks, built-up measurement notes, or appeal context..."
                  className="w-full rounded-xl border border-whisper-lavender bg-pure-white p-3 text-xs text-deep-violet-ink focus:border-hyper-indigo focus:outline-none"
                />
              </div>

              <Button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveVerification()}
                className="w-full bg-hyper-indigo font-semibold text-pure-white hover:bg-electric-violet"
              >
                <CheckCircle2 className="mr-1.5 h-4 w-4" />
                {saving ? 'Saving Verification...' : 'Save Human Verification'}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  )
}
