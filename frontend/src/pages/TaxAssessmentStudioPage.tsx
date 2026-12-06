import { useCallback, useEffect, useState } from 'react'
import { Calculator, Play, RefreshCw, ShieldAlert } from 'lucide-react'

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
import { fetchAssessmentResults, runAssessmentEngine } from '@/services/api'
import type { AssessmentResultsResponse } from '@/types/property'

export function TaxAssessmentStudioPage() {
  const [data, setData] = useState<AssessmentResultsResponse | null>(null)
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
    } catch {
      setError('Unable to load tax assessment studio data (/api/assessment/results).')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void loadResults()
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
    } catch {
      setError('Failed to execute Member 2 assessment engine run.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppShell
      title="Tax Assessment Studio"
      subtitle="Live execution & inspection of Member 2's Python formula engine (TAX_CONFIG rates, multipliers, and capped age depreciation)."
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadResults()}
          className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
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
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Engine Parameters & Trigger Card */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-7">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                    <Calculator className="h-4 w-4 text-hyper-indigo" />
                    Member 2 TAX_CONFIG Parameters
                  </CardTitle>
                  <p className="font-mono text-xs text-slate-violet">
                    estimated_tax = built_up_area_sqft × tax_rate × construction_multiplier × (1 − depreciation_percentage)
                  </p>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3">
                    <div className="mb-1.5 font-mono text-[11px] font-bold uppercase text-hyper-indigo">
                      Base Rates (₹/sqft)
                    </div>
                    {Object.entries(data.tax_config.base_rates).map(([k, v]) => (
                      <div key={k} className="flex justify-between py-0.5">
                        <span className="text-slate-violet">{k}</span>
                        <span className="font-mono font-bold text-deep-violet-ink">
                          ₹{Number(v).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3">
                    <div className="mb-1.5 font-mono text-[11px] font-bold uppercase text-hyper-indigo">
                      Construction Multipliers
                    </div>
                    {Object.entries(data.tax_config.construction_multipliers).map(([k, v]) => (
                      <div key={k} className="flex justify-between py-0.5">
                        <span className="text-slate-violet">{k}</span>
                        <span className="font-mono font-bold text-deep-violet-ink">
                          {Number(v).toFixed(2)}×
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3">
                    <div className="mb-1.5 font-mono text-[11px] font-bold uppercase text-hyper-indigo">
                      Depreciation Rules
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-violet">Per Year</span>
                      <span className="font-mono font-bold text-deep-violet-ink">
                        {formatDepreciationDecimalAsPct(data.tax_config.annual_depreciation)}
                      </span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-violet">Maximum Cap</span>
                      <span className="font-mono font-bold text-deep-violet-ink">
                        {formatDepreciationDecimalAsPct(data.tax_config.maximum_depreciation)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-violet">
                      Year: {data.latest_run?.assessment_year ?? 2026}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-5">
                <CardHeader className="pb-2">
                  <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                    Execute Live Recalculation Run
                  </CardTitle>
                  <p className="text-xs text-slate-violet">
                    Re-runs Member 2&apos;s pipeline on persisted parcels while preserving human audit verification notes.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4 pt-2 text-xs">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[140px]">
                      <label
                        htmlFor="tolerance-input"
                        className="mb-1 block font-mono text-[11px] font-bold uppercase text-slate-violet"
                      >
                        Audit Tolerance (%)
                      </label>
                      <Input
                        id="tolerance-input"
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={tolerance}
                        onChange={(e) => setTolerance(e.target.value)}
                        className="h-10 border-whisper-lavender font-mono"
                      />
                    </div>
                    <Button
                      type="button"
                      disabled={running}
                      onClick={() => void handleRunAssessment()}
                      className="h-10 bg-hyper-indigo px-5 font-semibold text-pure-white hover:bg-electric-violet"
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      {running ? 'Running Engine...' : 'Run Assessment'}
                    </Button>
                  </div>

                  {data.latest_run && (
                    <div className="rounded-xl border border-whisper-lavender bg-frost-grey/60 p-3 font-mono text-[11px] text-slate-violet space-y-1">
                      <div>
                        Run ID: <strong className="text-deep-violet-ink">{data.latest_run.run_id}</strong> ({data.latest_run.methodology_version})
                      </div>
                      <div>
                        Assessable: <strong className="text-deep-violet-ink">{data.latest_run.assessable_count}</strong> / {data.latest_run.total_properties} · Potential Add. Tax:{' '}
                        <strong className="text-[#BE123C]">{formatInr(data.latest_run.potential_additional_tax)}</strong>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Calculation Output Table */}
            <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
              <div className="flex items-center justify-between border-b border-whisper-lavender px-5 py-3.5 text-xs">
                <span className="font-semibold text-deep-violet-ink">
                  Property-Level Formula Outputs (Sorted by Tax Gap)
                </span>
                <span className="font-mono text-slate-violet">
                  {data.total} total records
                </span>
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
                    {data.items.map((item) => (
                      <TableRow key={item.property_id}>
                        <TableCell className="px-4 py-3 font-mono text-xs font-bold text-deep-violet-ink">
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
                    ))}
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
