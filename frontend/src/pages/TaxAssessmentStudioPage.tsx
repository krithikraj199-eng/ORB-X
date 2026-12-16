import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  Calculator,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import {
  AuditPriorityBadge,
  AuditStatusBadge,
} from '@/components/common/AuditStatusBadge'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
  formatDepreciationDecimalAsPct,
  formatInr,
  formatNumber,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import {
  fetchAssessmentResults,
  fetchPropertyDetail,
  runAssessmentEngine,
} from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import type {
  AssessmentResultsResponse,
  PropertySummary,
} from '@/types/property'

export function TaxAssessmentStudioPage() {
  const { user } = useAuth()
  const canExecuteAssessment = user?.role === 'Administrator' || user?.role === 'Municipal Assessor'
  const [searchParams] = useSearchParams()
  const [data, setData] = useState<AssessmentResultsResponse | null>(null)
  const [focusedParcel, setFocusedParcel] = useState<PropertySummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [tolerance, setTolerance] = useState('5.0')

  const loadResults = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAssessmentResults({ page, page_size: 10 })
      setData(res)
      if (res.latest_run) {
        setTolerance(String(res.latest_run.tolerance_percentage))
      }
      const requested = searchParams.get('property')
      if (requested) {
        try {
          const detail = await fetchPropertyDetail(requested)
          setFocusedParcel(detail)
        } catch {
          if (res.items.length > 0) setFocusedParcel(res.items[0])
        }
      } else if (res.items.length > 0) {
        setFocusedParcel((prev) => prev ?? res.items[0])
      }
    } catch {
      setError('Unable to load tax assessment studio data (/api/assessment/results).')
    } finally {
      setLoading(false)
    }
  }, [page, searchParams])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadResults()
    })
    return () => {
      active = false
    }
  }, [loadResults])

  const handleRunAssessment = async () => {
    const parsedTol = Number(tolerance)
    if (Number.isNaN(parsedTol) || parsedTol < 0 || parsedTol > 100) {
      setError('Tolerance percentage must be between 0 and 100.')
      return
    }
    setRunning(true)
    setError(null)
    try {
      const res = await runAssessmentEngine({
        tolerance_percentage: parsedTol,
      })
      setData(res)
      setPage(1)
      if (focusedParcel) {
        try {
          const refreshed = await fetchPropertyDetail(focusedParcel.property_id)
          setFocusedParcel(refreshed)
        } catch {
          if (res.items.length > 0) setFocusedParcel(res.items[0])
        }
      }
    } catch {
      setError('Failed to execute Member 2 assessment engine run.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppShell
      title="Tax Assessment Studio"
      subtitle="Live calculation breakdown & run execution powered directly by Member 2's Python tax engine (TAX_CONFIG)."
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-whisper-lavender bg-pure-white px-2.5 py-1">
            <label htmlFor="studio-tolerance-input" className="font-mono text-[10px] font-bold uppercase text-slate-violet">
              Tol %
            </label>
            <Input
              id="studio-tolerance-input"
              name="tolerance"
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value)}
              className="h-7 w-16 border-none bg-transparent px-1 font-mono text-xs font-bold focus-visible:ring-0"
            />
          </div>
          <Button
            type="button"
            disabled={running || !canExecuteAssessment}
            title={
              canExecuteAssessment
                ? 'Execute Member 2 assessment engine'
                : 'Read-only access (Auditor / Viewer role cannot execute assessments)'
            }
            onClick={() => void handleRunAssessment()}
            size="sm"
            className="h-9 bg-electric-violet px-4 font-semibold text-pure-white hover:bg-hyper-indigo disabled:opacity-50"
          >
            <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {!canExecuteAssessment
              ? 'Read-Only Role'
              : running
                ? 'Running Engine...'
                : 'Run Assessment'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadResults()}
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
          <AlertTitle>Assessment Studio Notice</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !data ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Selected Parcel 3-Card Financial Comparison (Stitch tax-assessment-studio.png) */}
            {focusedParcel && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-whisper-lavender bg-pure-white px-5 py-3.5 shadow-xs">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase text-slate-violet">
                        Selected Parcel
                      </span>
                      <div className="font-mono text-base font-bold text-electric-violet">
                        {focusedParcel.property_id}
                      </div>
                    </div>
                    <div className="h-7 w-px bg-whisper-lavender" />
                    <div>
                      <span className="font-mono text-[10px] uppercase text-slate-violet">Ward</span>
                      <div className="font-semibold text-deep-violet-ink">
                        Ward {focusedParcel.ward_no ?? '—'}
                      </div>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase text-slate-violet">Category</span>
                      <div className="font-semibold text-deep-violet-ink">
                        {focusedParcel.property_type ?? '—'} ({focusedParcel.construction_type ?? '—'})
                      </div>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase text-slate-violet">Built-Up Area</span>
                      <div className="font-mono font-bold text-deep-violet-ink">
                        {formatNumber(focusedParcel.built_up_area_sqft)} sqft
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <AuditStatusBadge status={focusedParcel.audit_status} />
                    <AuditPriorityBadge priority={focusedParcel.audit_priority} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Card className="border-whisper-lavender bg-pure-white shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-slate-violet">
                        Recorded Property Tax
                      </div>
                      <div className="mt-2 font-mono text-3xl font-bold text-deep-violet-ink">
                        {formatInr(focusedParcel.recorded_tax)}
                      </div>
                      <div className="mt-1 text-xs text-slate-violet">
                        Municipal roll · Assessment Year {focusedParcel.assessment_year ?? 2026}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-whisper-lavender bg-pure-white shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-slate-violet">
                        Estimated Property Tax
                      </div>
                      <div className="mt-2 font-mono text-3xl font-bold text-electric-violet">
                        {formatInr(focusedParcel.estimated_tax)}
                      </div>
                      <div className="mt-1 text-xs text-slate-violet">
                        Member 2 Python output · {data.latest_run?.engine_version ?? 'member2_live'}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E11D48]/25 bg-gradient-to-br from-pure-white to-[#FFE4E6]/35 shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-[#9F1239]">
                        Tax Difference
                      </div>
                      <div className="mt-2 flex items-baseline gap-2.5">
                        <span className="font-mono text-3xl font-bold text-[#BE123C]">
                          {formatSignedInr(focusedParcel.tax_difference)}
                        </span>
                        <span className="rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[11px] font-bold text-pure-white">
                          {formatPct(focusedParcel.discrepancy_percentage, true)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-violet">
                        {focusedParcel.audit_reason}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Calculation Breakdown Ledger + Assessment Methodology Card */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-8">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                        <Calculator className="h-4 w-4 text-hyper-indigo" />
                        Calculation Breakdown ({focusedParcel.property_id})
                      </CardTitle>
                      <p className="text-xs text-slate-violet">
                        Engine-supplied parameters from backend Member 2 contract (no frontend tax calculation).
                      </p>
                    </CardHeader>
                    <CardContent className="overflow-x-auto pt-2">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-whisper-lavender font-mono text-[11px] uppercase text-slate-violet">
                            <th className="py-2 pr-4">Factor / Parameter</th>
                            <th className="py-2 px-3">Source</th>
                            <th className="py-2 pl-3 text-right">Engine Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-whisper-lavender/60">
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-deep-violet-ink">
                              Built-Up Area (Tax Calculation Basis)
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-violet">
                              Parcel Input
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {formatNumber(focusedParcel.built_up_area_sqft)} sqft
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-deep-violet-ink">
                              Category Base Rate ({focusedParcel.property_type})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-hyper-indigo">
                              TAX_CONFIG Output
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {focusedParcel.tax_rate !== null
                                ? `₹${focusedParcel.tax_rate.toFixed(2)} / sqft`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-deep-violet-ink">
                              Construction Multiplier ({focusedParcel.construction_type})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-hyper-indigo">
                              TAX_CONFIG Output
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {focusedParcel.construction_multiplier !== null
                                ? `${focusedParcel.construction_multiplier.toFixed(2)}×`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-deep-violet-ink">
                              Age Depreciation ({focusedParcel.building_age ?? '—'} yrs, capped at{' '}
                              {formatDepreciationDecimalAsPct(data.tax_config.maximum_depreciation)})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-hyper-indigo">
                              Engine Output
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              −{formatDepreciationDecimalAsPct(focusedParcel.depreciation_percentage)}
                            </td>
                          </tr>
                          <tr className="bg-soft-lavender/20">
                            <td className="py-3 pr-4 font-bold text-deep-violet-ink">
                              Final Estimated Tax
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] font-bold text-electric-violet">
                              calculate_tax()
                            </td>
                            <td className="py-3 pl-3 text-right font-mono text-sm font-bold text-electric-violet">
                              {formatInr(focusedParcel.estimated_tax)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-4">
                    <CardHeader className="pb-2">
                      <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                        Assessment Methodology &amp; Run Metadata
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-2 text-xs">
                      <div className="rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-violet">Run ID</span>
                          <span className="font-mono font-bold text-deep-violet-ink">
                            {data.latest_run?.run_id ?? '—'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-violet">Methodology</span>
                          <span className="font-mono font-semibold text-deep-violet-ink">
                            {data.latest_run?.methodology_version ?? '2026.1-tn-demo'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-violet">Tolerance</span>
                          <span className="font-mono font-bold text-hyper-indigo">
                            ±{data.latest_run?.tolerance_percentage ?? 5}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-violet">Annual / Max Dep.</span>
                          <span className="font-mono font-semibold">
                            {formatDepreciationDecimalAsPct(data.tax_config.annual_depreciation)} /{' '}
                            {formatDepreciationDecimalAsPct(data.tax_config.maximum_depreciation)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <Button
                          asChild
                          className="w-full bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
                        >
                          <Link
                            to={`/app/audit?search=${encodeURIComponent(focusedParcel.property_id)}`}
                          >
                            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                            Send to Audit Centre
                            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          className="w-full border-whisper-lavender text-deep-violet-ink"
                        >
                          <Link
                            to={`/app/gis?property=${encodeURIComponent(focusedParcel.property_id)}`}
                          >
                            Inspect Location on GIS Map
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}

            {/* Roll Calculation Table (Click any parcel to inspect above) */}
            <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
              <div className="flex items-center justify-between border-b border-whisper-lavender px-5 py-3.5 text-xs">
                <span className="font-semibold text-deep-violet-ink">
                  Property-Level Formula Roll (Click any row to inspect calculation breakdown above)
                </span>
                <span className="font-mono text-slate-violet">{data.total} records</span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-frost-grey/70">
                      <TableHead className="px-4 py-3 font-mono text-[11px]">Property ID</TableHead>
                      <TableHead className="px-4 py-3 font-mono text-[11px]">Type / Const.</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Built-Up</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Rate × Mult</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Dep %</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Recorded</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Estimated</TableHead>
                      <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Discrepancy</TableHead>
                      <TableHead className="px-4 py-3 font-mono text-[11px]">Status / Priority</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((item) => {
                      const isFocused = focusedParcel?.property_id === item.property_id
                      return (
                        <TableRow
                          key={item.property_id}
                          onClick={() => setFocusedParcel(item)}
                          className={`cursor-pointer transition-colors ${
                            isFocused ? 'bg-soft-lavender/30' : 'hover:bg-frost-grey/60'
                          }`}
                        >
                          <TableCell className="px-4 py-3 font-mono text-xs font-bold text-electric-violet">
                            {item.property_id}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-xs text-slate-violet">
                            {item.property_type} · {item.construction_type}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs">
                            {formatNumber(item.built_up_area_sqft)}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs">
                            {item.tax_rate !== null && item.construction_multiplier !== null
                              ? `₹${item.tax_rate.toFixed(1)} × ${item.construction_multiplier.toFixed(2)}`
                              : '—'}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs">
                            {formatDepreciationDecimalAsPct(item.depreciation_percentage)}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs">
                            {formatInr(item.recorded_tax)}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold text-hyper-indigo">
                            {formatInr(item.estimated_tax)}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold">
                            <div>{formatSignedInr(item.tax_difference)}</div>
                            <div className="text-[11px] font-normal text-slate-violet">
                              {formatPct(item.discrepancy_percentage, true)}
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <AuditStatusBadge status={item.audit_status} />
                              <AuditPriorityBadge priority={item.audit_priority} />
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              {data.total_pages > 1 && (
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
          </div>
        )
      )}
    </AppShell>
  )
}
