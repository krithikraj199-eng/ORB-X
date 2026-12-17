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
  formatEngineLabel,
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
      setError('Failed to execute tax assessment engine run.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppShell
      title="Tax Assessment Studio"
      subtitle="Calculation breakdown & run execution powered by Assessment Engine v2.0 (hypothetical academic tax rates)."
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-2.5 py-1">
            <label htmlFor="studio-tolerance-input" className="font-mono text-[10px] font-bold uppercase text-ink-muted">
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
                ? 'Run Assessment Engine v2.0 recalculation'
                : 'Read-only access (Auditor / Viewer role cannot execute assessments)'
            }
            onClick={() => void handleRunAssessment()}
            size="sm"
            className="h-9 bg-brand-accent px-4 font-semibold text-brand-accent-fg hover:opacity-90 disabled:opacity-50"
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
            className="h-9 border-edge bg-surface font-semibold text-ink"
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
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge bg-surface px-5 py-3.5 shadow-xs">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                        Selected Parcel
                      </span>
                      <div className="font-mono text-base font-bold text-brand-accent-ink">
                        {focusedParcel.property_id}
                      </div>
                    </div>
                    <div className="h-7 w-px bg-edge" />
                    <div>
                      <span className="font-mono text-[10px] uppercase text-ink-muted">Ward</span>
                      <div className="font-semibold text-ink">
                        Ward {focusedParcel.ward_no ?? '—'}
                      </div>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase text-ink-muted">Category</span>
                      <div className="font-semibold text-ink">
                        {focusedParcel.property_type ?? '—'} ({focusedParcel.construction_type ?? '—'})
                      </div>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase text-ink-muted">Built-Up Area</span>
                      <div className="font-mono font-bold text-ink">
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
                  <Card className="border-edge bg-surface shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-ink-muted">
                        Recorded Property Tax
                      </div>
                      <div className="mt-2 font-mono text-3xl font-bold text-ink">
                        {formatInr(focusedParcel.recorded_tax)}
                      </div>
                      <div className="mt-1 text-xs text-ink-muted">
                        Municipal roll · Assessment Year {focusedParcel.assessment_year ?? 2026}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-edge bg-surface shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-ink-muted">
                        Estimated Property Tax
                      </div>
                      <div className="mt-2 font-mono text-3xl font-bold text-brand-accent-ink">
                        {formatInr(focusedParcel.estimated_tax)}
                      </div>
                      <div className="mt-1 text-xs text-ink-muted">
                        Server output · {formatEngineLabel(data.latest_run?.engine_version)}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-[#E11D48]/25 bg-gradient-to-br from-pure-white to-[#FFE4E6]/35 shadow-xs">
                    <CardContent className="p-5">
                      <div className="text-xs font-semibold text-status-flagged-ink">
                        Tax Difference
                      </div>
                      <div className="mt-2 flex items-baseline gap-2.5">
                        <span className="font-mono text-3xl font-bold text-status-flagged-ink">
                          {formatSignedInr(focusedParcel.tax_difference)}
                        </span>
                        <span className="rounded-full bg-status-flagged px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                          {formatPct(focusedParcel.discrepancy_percentage, true)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-ink-muted">
                        {focusedParcel.audit_reason}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Calculation Breakdown Ledger + Assessment Methodology Card */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  <Card className="border-edge bg-surface shadow-xs xl:col-span-8">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-ink">
                        <Calculator className="h-4 w-4 text-brand-accent-ink" />
                        Calculation Breakdown ({focusedParcel.property_id})
                      </CardTitle>
                      <p className="text-xs text-ink-muted">
                        Authoritative calculation factors returned by Assessment Engine v2.0 (computed server-side).
                      </p>
                    </CardHeader>
                    <CardContent className="overflow-x-auto pt-2">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-edge font-mono text-[11px] uppercase text-ink-muted">
                            <th className="py-2 pr-4">Factor / Parameter</th>
                            <th className="py-2 px-3">Source</th>
                            <th className="py-2 pl-3 text-right">Engine Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-edge/60">
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-ink">
                              Built-Up Area (Tax Calculation Basis)
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-ink-muted">
                              Parcel Input
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {formatNumber(focusedParcel.built_up_area_sqft)} sqft
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-ink">
                              Category Base Rate ({focusedParcel.property_type})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-brand-accent-ink">
                              Engine Parameter
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {focusedParcel.tax_rate !== null
                                ? `₹${focusedParcel.tax_rate.toFixed(2)} / sqft`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-ink">
                              Construction Multiplier ({focusedParcel.construction_type})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-brand-accent-ink">
                              Engine Parameter
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              {focusedParcel.construction_multiplier !== null
                                ? `${focusedParcel.construction_multiplier.toFixed(2)}×`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 pr-4 font-medium text-ink">
                              Age Depreciation ({focusedParcel.building_age ?? '—'} yrs, capped at{' '}
                              {formatDepreciationDecimalAsPct(data.tax_config.maximum_depreciation)})
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-brand-accent-ink">
                              Engine Output
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold">
                              −{formatDepreciationDecimalAsPct(focusedParcel.depreciation_percentage)}
                            </td>
                          </tr>
                          <tr className="bg-brand-accent-soft/30">
                            <td className="py-3 pr-4 font-bold text-ink">
                              Final Estimated Tax
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] font-bold text-brand-accent-ink">
                              Assessment Engine v2.0
                            </td>
                            <td className="py-3 pl-3 text-right font-mono text-sm font-bold text-brand-accent-ink">
                              {formatInr(focusedParcel.estimated_tax)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <Card className="border-edge bg-surface shadow-xs xl:col-span-4">
                    <CardHeader className="pb-2">
                      <CardTitle className="font-brand text-base font-bold text-ink">
                        Assessment Methodology &amp; Run Metadata
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-2 text-xs">
                      <div className="rounded-xl border border-edge bg-canvas/60 p-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Run ID</span>
                          <span className="font-mono font-bold text-ink">
                            {data.latest_run?.run_id ?? '—'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Methodology</span>
                          <span className="font-mono font-semibold text-ink">
                            {data.latest_run?.methodology_version ?? '2026.1-tn-demo'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Tolerance</span>
                          <span className="font-mono font-bold text-brand-accent-ink">
                            ±{data.latest_run?.tolerance_percentage ?? 5}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-muted">Annual / Max Dep.</span>
                          <span className="font-mono font-semibold">
                            {formatDepreciationDecimalAsPct(data.tax_config.annual_depreciation)} /{' '}
                            {formatDepreciationDecimalAsPct(data.tax_config.maximum_depreciation)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <Button
                          asChild
                          className="w-full bg-brand-accent font-semibold text-brand-accent-fg hover:opacity-90"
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
                          className="w-full border-edge text-ink"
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
            <Card className="overflow-hidden border-edge bg-surface shadow-xs">
              <div className="flex items-center justify-between border-b border-edge px-5 py-3.5 text-xs">
                <span className="font-semibold text-ink">
                  Property-Level Formula Roll (Click any row to inspect calculation breakdown above)
                </span>
                <span className="font-mono text-ink-muted">{data.total} records</span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-canvas/70">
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
                            isFocused ? 'bg-brand-accent-soft/40' : 'hover:bg-canvas/60'
                          }`}
                        >
                          <TableCell className="px-4 py-3 font-mono text-xs font-bold text-brand-accent-ink">
                            {item.property_id}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-xs text-ink-muted">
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
                          <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold text-brand-accent-ink">
                            {formatInr(item.estimated_tax)}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold">
                            <div>{formatSignedInr(item.tax_difference)}</div>
                            <div className="text-[11px] font-normal text-ink-muted">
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
                <div className="flex items-center justify-between border-t border-edge px-5 py-3 text-xs">
                  <span className="font-mono text-ink-muted">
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
