import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  IndianRupee,
  MapPin,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { AUDIT_STATUS_COLORS } from '@/components/common/AuditStatusBadge'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatInr,
  formatInrCompact,
  formatNumber,
  formatSignedInr,
} from '@/lib/formatters'
import { fetchDashboardSummary } from '@/services/api'
import type { AuditStatus, DashboardSummaryResponse } from '@/types/property'

const ORDERED_STATUSES: AuditStatus[] = [
  'Matched',
  'Under-assessed',
  'Over-assessed',
  'Missing data',
]

export function OverviewDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchDashboardSummary()
      setSummary(data)
    } catch {
      setError('Unable to load dashboard analytics from FastAPI (/api/dashboard/summary).')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  const statusChartData = summary
    ? ORDERED_STATUSES.map((status) => ({
        name: status,
        value: summary.status_counts[status] ?? 0,
        color: AUDIT_STATUS_COLORS[status],
      }))
    : []

  return (
    <AppShell
      title="Executive Overview Dashboard"
      subtitle="Live municipal property roll metrics computed directly by Member 2's Python tax assessment and discrepancy engine."
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            asChild
            size="sm"
            className="h-9 bg-hyper-indigo font-semibold text-pure-white hover:bg-electric-violet"
          >
            <Link to="/app/gis">
              <MapPin className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Open GIS Workspace
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadSummary()}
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
          <AlertTitle>Dashboard Sync Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {!loading && summary && (
        <div className="space-y-6">
          {/* Demonstration & Coverage Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hyper-indigo/20 bg-soft-lavender/35 px-4 py-3 text-xs text-deep-violet-ink">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-hyper-indigo" />
              <span>{summary.demonstration_notice}</span>
            </div>
            <span className="font-mono font-bold text-hyper-indigo">
              {summary.gis_valid_count} GIS-mappable · {summary.gis_invalid_count} missing GIS coords
            </span>
          </div>

          {/* Primary KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="border-whisper-lavender bg-pure-white shadow-xs">
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-violet">
                  <span>TOTAL PROPERTIES</span>
                  <Building2 className="h-4 w-4 text-hyper-indigo" />
                </div>
                <div className="mt-2 font-brand text-3xl font-bold tabular-nums text-deep-violet-ink">
                  {formatNumber(summary.total_properties)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-violet">
                  <span>{summary.total_wards} wards covered</span>
                  <span className="font-mono font-semibold text-hyper-indigo">
                    {summary.assessable_count} assessable
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-whisper-lavender bg-pure-white shadow-xs">
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-violet">
                  <span>DISCREPANCY FLAGS</span>
                  <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
                </div>
                <div className="mt-2 font-brand text-3xl font-bold tabular-nums text-[#E11D48]">
                  {formatNumber(summary.discrepancy_flag_count)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-violet">
                  <span>{summary.under_assessed_count} under-assessed</span>
                  <span>{summary.over_assessed_count} over-assessed</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-whisper-lavender bg-pure-white shadow-xs">
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-violet">
                  <span>RECORDED VS ESTIMATED TAX</span>
                  <IndianRupee className="h-4 w-4 text-hyper-indigo" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-deep-violet-ink">
                  {formatInr(summary.estimated_tax_sum, 0)}
                </div>
                <div className="mt-2 space-y-0.5 text-xs text-slate-violet">
                  <div>
                    Recorded (roll):{' '}
                    <span className="font-mono font-semibold text-deep-violet-ink">
                      {formatInr(summary.recorded_tax_sum, 0)}
                    </span>
                  </div>
                  <div className="text-[11px]">
                    Net gap ({summary.assessable_count} assessable):{' '}
                    <span className="font-mono font-bold text-hyper-indigo">
                      {formatSignedInr(summary.net_tax_difference)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E11D48]/25 bg-gradient-to-br from-pure-white to-[#FFE4E6]/35 shadow-xs">
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#9F1239]">
                  <span>POTENTIAL ADDITIONAL TAX</span>
                  <TrendingUp className="h-4 w-4 text-[#E11D48]" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#BE123C]">
                  {formatInr(summary.potential_additional_tax, 2)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-violet">
                  <span>From {summary.under_assessed_count} under-assessed</span>
                  <Link
                    to="/app/audit"
                    className="inline-flex items-center gap-1 font-semibold text-hyper-indigo hover:underline"
                  >
                    Audit <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analytics Row: Ward Comparison Bar Chart + Audit Distribution */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-8">
              <CardHeader className="pb-2">
                <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                  Ward-Wise Recorded vs Estimated Tax (Wards 1–{summary.total_wards})
                </CardTitle>
                <p className="text-xs text-slate-violet">
                  Financial comparison aggregated directly from Member 2 calculations · Missing data rows ({summary.missing_data_count}) excluded from estimated tax totals.
                </p>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-[320px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.ward_breakdown}
                      margin={{ top: 10, right: 16, left: 6, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E2F0" vertical={false} />
                      <XAxis
                        dataKey="ward_no"
                        tickFormatter={(val) => `W${val}`}
                        tick={{ fontSize: 11, fill: '#4E4766' }}
                      />
                      <YAxis
                        tickFormatter={(val) => formatInrCompact(Number(val))}
                        tick={{ fontSize: 11, fill: '#4E4766' }}
                        width={68}
                      />
                      <Tooltip
                        formatter={(value: unknown, name: unknown) => [
                          formatInr(Number(value), 2),
                          String(name),
                        ]}
                        labelFormatter={(label) => `Ward ${label}`}
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#E4E2F0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        dataKey="recorded_tax_sum"
                        name="Recorded Tax"
                        fill="#7E7896"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="estimated_tax_sum"
                        name="Estimated Tax"
                        fill="#5145F5"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-4">
              <CardHeader className="pb-2">
                <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                  Audit Status Distribution
                </CardTitle>
                <p className="text-xs text-slate-violet">
                  ±{summary.latest_run?.tolerance_percentage ?? 5}% tolerance classification
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-[210px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: unknown, name: unknown) => [
                          `${value} properties`,
                          String(name),
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {statusChartData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-lg border border-whisper-lavender px-2.5 py-1.5"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-deep-violet-ink">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono font-bold text-deep-violet-ink">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Property Type Revenue & Priority Table */}
          <Card className="border-whisper-lavender bg-pure-white shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
                Property Category Assessment Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-whisper-lavender font-mono text-[11px] uppercase tracking-wider text-slate-violet">
                    <th className="py-2.5 pr-4">Property Type</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-right">Assessable</th>
                    <th className="py-2.5 px-3 text-right">Under-assessed</th>
                    <th className="py-2.5 px-3 text-right">Over-assessed</th>
                    <th className="py-2.5 px-3 text-right">Missing Data</th>
                    <th className="py-2.5 px-3 text-right">Recorded Tax</th>
                    <th className="py-2.5 px-3 text-right">Estimated Tax</th>
                    <th className="py-2.5 pl-3 text-right">Potential Add. Tax</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.property_type_breakdown.map((row) => (
                    <tr key={row.property_type} className="border-b border-whisper-lavender/60 last:border-0">
                      <td className="py-3 pr-4 font-semibold text-deep-violet-ink">
                        {row.property_type}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold">{row.total}</td>
                      <td className="py-3 px-3 text-right font-mono">{row.assessable}</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#E11D48]">
                        {row.under_assessed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#D97706]">
                        {row.over_assessed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-violet">
                        {row.missing_data}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {formatInr(row.recorded_tax_sum, 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-hyper-indigo">
                        {formatInr(row.estimated_tax_sum, 0)}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono font-bold text-[#BE123C]">
                        {formatInr(row.potential_additional_tax, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  )
}
