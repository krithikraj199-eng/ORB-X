import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Database,
  Flag,
  IndianRupee,
  MapPin,
  Maximize2,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'

import {
  AuditPriorityBadge,
  AuditStatusBadge,
} from '@/components/common/AuditStatusBadge'
import { AUDIT_STATUS_COLORS } from '@/lib/statusColors'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { usePreferences } from '@/hooks/usePreferences'
import {
  formatDemonstrationNotice,
  formatEngineLabel,
  formatInr,
  formatInrCompact,
  formatNumber,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import {
  fetchAuditResults,
  fetchDashboardSummary,
  fetchGisProperties,
} from '@/services/api'
import type {
  AuditStatus,
  DashboardSummaryResponse,
  GisPropertiesResponse,
  PropertySummary,
} from '@/types/property'

const ORDERED_STATUSES: AuditStatus[] = [
  'Matched',
  'Under-assessed',
  'Over-assessed',
  'Missing data',
]

export function OverviewDashboardPage() {
  const navigate = useNavigate()
  const { preferences } = usePreferences()
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null)
  const [gisPreview, setGisPreview] = useState<GisPropertiesResponse | null>(null)
  const [recentFindings, setRecentFindings] = useState<PropertySummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [chartMode, setChartMode] = useState<'tax' | 'audit'>('tax')
  const [quickQuery, setQuickQuery] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dashRes, gisRes, auditRes] = await Promise.all([
        fetchDashboardSummary(),
        fetchGisProperties({}),
        fetchAuditResults({
          audit_status: 'Under-assessed',
          sort_by: 'tax_difference',
          sort_dir: 'desc',
          page: 1,
          page_size: 4,
        }),
      ])
      setSummary(dashRes)
      setGisPreview(gisRes)
      setRecentFindings(auditRes.items)
    } catch {
      setError('Unable to load live dashboard telemetry from FastAPI (/api/dashboard/summary).')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadAll()
    })
    return () => {
      active = false
    }
  }, [loadAll])

  const handleQuickJump = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = quickQuery.trim()
    if (!trimmed) return
    navigate(`/app/properties?search=${encodeURIComponent(trimmed)}`)
  }

  const animateCharts = !preferences.reduceMotion

  const gisScatterSeries = gisPreview
    ? ORDERED_STATUSES.map((status) => ({
        status,
        color: AUDIT_STATUS_COLORS[status],
        points: gisPreview.items
          .filter((item) => item.audit_status === status)
          .map((item) => ({
            lon: item.longitude,
            lat: item.latitude,
            property_id: item.property_id,
            ward_no: item.ward_no,
          })),
      }))
    : []

  return (
    <AppShell
      title="Overview Dashboard"
      subtitle="Municipal property tax analytics, spatial telemetry preview & discrepancy audit overview (Assessment Year 2026)."
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleQuickJump} className="relative hidden sm:block">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="overview-quick-jump"
              name="quickJump"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Jump to Property ID or Ward..."
              aria-label="Jump to property record"
              className="h-9 w-56 border-edge bg-canvas/80 pl-8 text-xs text-ink"
            />
          </form>
          <Button
            asChild
            size="sm"
            className="h-9 bg-brand-accent font-semibold text-brand-accent-fg hover:opacity-90"
          >
            <Link to="/app/gis">
              <MapPin className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Open GIS Workspace
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadAll()}
            className="h-9 border-edge bg-surface font-semibold text-ink"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {error && (
        <Alert variant="destructive" className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <AlertTitle>Dashboard Sync Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadAll()}
            className="h-8 border-current bg-surface text-xs font-semibold text-ink"
          >
            Retry Sync
          </Button>
        </Alert>
      )}

      {!loading && summary && summary.total_properties === 0 && (
        <Alert className="mb-5 border-edge bg-brand-accent-soft/50 text-ink">
          <AlertTitle className="font-brand text-sm font-bold">Empty Municipal Roll (0 Parcels)</AlertTitle>
          <AlertDescription className="text-xs text-ink-muted">
            The database currently contains zero property records. An Administrator can ingest a validated municipal CSV roll from Data Management.
          </AlertDescription>
        </Alert>
      )}

      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Skeleton className="h-[360px] rounded-2xl xl:col-span-8" />
            <Skeleton className="h-[360px] rounded-2xl xl:col-span-4" />
          </div>
        </div>
      )}

      {!loading && summary && (
        <div className="space-y-6">
          {/* Transparent Coverage Notice */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-edge bg-brand-accent-soft/45 px-4 py-2.5 text-xs text-ink">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-accent" />
              <span>{formatDemonstrationNotice(summary.demonstration_notice)}</span>
            </div>
            <span className="font-mono font-bold text-brand-accent-ink">
              Tolerance ±{summary.latest_run?.tolerance_percentage ?? 5}% ·{' '}
              {summary.gis_valid_count} GIS-valid / {summary.total_properties} total
            </span>
          </div>

          {/* 5-Card Executive KPI Strip (100% Dynamic) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Card className="border-edge bg-surface shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <span>Total Properties</span>
                  <Building2 className="h-4 w-4 text-brand-accent-ink" />
                </div>
                <div className="mt-2 font-brand text-3xl font-bold tabular-nums text-ink">
                  {formatNumber(summary.total_properties)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="rounded-md bg-brand-accent-soft px-2 py-0.5 font-mono text-[11px] font-bold text-brand-accent-ink">
                    {summary.total_wards} wards
                  </span>
                  <Link to="/app/properties" className="text-[11px] font-semibold text-ink-muted hover:text-brand-accent-ink">
                    View roll →
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card className="border-edge bg-surface shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <span>Recorded Tax Roll</span>
                  <IndianRupee className="h-4 w-4 text-ink-muted" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
                  {formatInr(summary.recorded_tax_sum, 0)}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="rounded-md bg-canvas px-2 py-0.5 font-mono font-semibold text-ink">
                    {summary.assessable_count} assessable
                  </span>
                  <span>{summary.missing_data_count} missing roll</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-edge bg-surface shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <span>Estimated Tax</span>
                  <TrendingUp className="h-4 w-4 text-brand-accent-ink" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-brand-accent-ink">
                  {formatInr(summary.estimated_tax_sum, 0)}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-ink-muted">
                  <span className="rounded-md bg-brand-accent-soft/60 px-2 py-0.5 font-mono text-[10px] font-bold text-ink whitespace-nowrap">
                    {formatEngineLabel(summary.latest_run?.engine_version)}
                  </span>
                  <span
                    className="whitespace-nowrap"
                    title="Net difference across comparable assessable properties only"
                  >
                    Comp. delta {formatSignedInr(summary.assessable_net_tax_difference)}
                  </span>
                </div>
                {(summary.missing_recorded_estimated_tax_sum ?? 0) > 0 && (
                  <div className="mt-1.5 flex items-center justify-between border-t border-edge/70 pt-1.5 font-mono text-[10px] text-ink-muted">
                    <span>Comp: {formatInr(summary.comparable_estimated_tax_sum ?? 0, 0)}</span>
                    <span>Miss-rec: {formatInr(summary.missing_recorded_estimated_tax_sum ?? 0, 0)}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-status-flagged/30 bg-surface shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-status-flagged-ink">
                  <span>Potential Additional Tax</span>
                  <AlertTriangle className="h-4 w-4 text-status-flagged" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-status-flagged-ink">
                  {formatInr(summary.potential_additional_tax, 2)}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="rounded-md bg-status-flagged-bg px-2 py-0.5 font-mono font-bold text-status-flagged-ink">
                    {summary.under_assessed_count} under-assessed
                  </span>
                  <Link
                    to="/app/audit?audit_status=Under-assessed"
                    className="font-semibold text-brand-accent-ink hover:underline"
                  >
                    Inspect →
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card className="border-edge bg-surface shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <span>Flagged &amp; Data Quality</span>
                  <Flag className="h-4 w-4 text-[#D97706]" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-brand text-3xl font-bold tabular-nums text-ink">
                    {summary.discrepancy_flag_count}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    + {summary.missing_data_count} missing
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
                  <span>{summary.priority_counts.High ?? 0} High priority</span>
                  <Link
                    to="/app/audit?audit_status=Missing+data"
                    className="font-semibold text-brand-accent-ink hover:underline"
                  >
                    Data gaps →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Analytical Row: Ward Bar Chart + Spatial Preview */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Card className="border-edge bg-surface shadow-xs xl:col-span-8">
              <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="font-brand text-base font-bold text-ink">
                    Ward-Wise {chartMode === 'tax' ? 'Tax Comparison' : 'Discrepancy Breakdown'} (Wards 1–{summary.total_wards})
                  </CardTitle>
                  <p className="text-xs text-ink-muted">
                    Click any ward bar to open filtered Parcel Records · {summary.missing_data_count} missing-data rows excluded from tax totals
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-edge bg-canvas p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setChartMode('tax')}
                    className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                      chartMode === 'tax'
                        ? 'bg-surface text-brand-accent-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Tax Roll Comparison
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('audit')}
                    className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                      chartMode === 'audit'
                        ? 'bg-surface text-brand-accent-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Audit Counts
                  </button>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-[310px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartMode === 'tax' ? (
                      <BarChart
                        data={summary.ward_breakdown}
                        margin={{ top: 8, right: 12, left: 6, bottom: 4 }}
                        onClick={(state) => {
                          const label = state?.activeLabel
                          if (label) navigate(`/app/properties?ward=${label}`)
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis
                          dataKey="ward_no"
                          tickFormatter={(val) => `W${val}`}
                          tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                        />
                        <YAxis
                          tickFormatter={(val) => formatInrCompact(Number(val))}
                          tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                          width={64}
                        />
                        <Tooltip
                          formatter={(value: unknown, name: unknown) => [
                            formatInr(Number(value), 2),
                            String(name),
                          ]}
                          labelFormatter={(label) => `Ward ${label} (click to inspect)`}
                          contentStyle={{
                            borderRadius: '12px',
                            borderColor: 'var(--border)',
                            backgroundColor: 'var(--card)',
                            color: 'var(--foreground)',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          isAnimationActive={animateCharts}
                          animationDuration={400}
                          dataKey="recorded_tax_sum"
                          name="Recorded Tax"
                          fill="var(--ca-chart-4)"
                          radius={[4, 4, 0, 0]}
                          className="cursor-pointer"
                        />
                        <Bar
                          isAnimationActive={animateCharts}
                          animationDuration={400}
                          dataKey="estimated_tax_sum"
                          name="Estimated Tax"
                          fill="var(--ca-chart-2)"
                          radius={[4, 4, 0, 0]}
                          className="cursor-pointer"
                        />
                      </BarChart>
                    ) : (
                      <BarChart
                        data={summary.ward_breakdown}
                        margin={{ top: 8, right: 12, left: 6, bottom: 4 }}
                        onClick={(state) => {
                          const label = state?.activeLabel
                          if (label) navigate(`/app/properties?ward=${label}`)
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis
                          dataKey="ward_no"
                          tickFormatter={(val) => `W${val}`}
                          tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                        />
                        <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} width={42} />
                        <Tooltip
                          labelFormatter={(label) => `Ward ${label} (click to inspect)`}
                          contentStyle={{
                            borderRadius: '12px',
                            borderColor: 'var(--border)',
                            backgroundColor: 'var(--card)',
                            color: 'var(--foreground)',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          isAnimationActive={animateCharts}
                          dataKey="matched"
                          stackId="a"
                          name="Matched"
                          fill="#0D9488"
                        />
                        <Bar
                          isAnimationActive={animateCharts}
                          dataKey="under_assessed"
                          stackId="a"
                          name="Under-assessed"
                          fill="#E11D48"
                        />
                        <Bar
                          isAnimationActive={animateCharts}
                          dataKey="over_assessed"
                          stackId="a"
                          name="Over-assessed"
                          fill="#D97706"
                        />
                        <Bar
                          isAnimationActive={animateCharts}
                          dataKey="missing_data"
                          stackId="a"
                          name="Missing data"
                          fill="#475569"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Genuine Live Spatial Distribution Preview Card */}
            <Card className="flex flex-col justify-between border-edge bg-surface shadow-xs xl:col-span-4">
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-1">
                <div>
                  <CardTitle className="font-brand text-base font-bold text-ink">
                    GIS Map Preview
                  </CardTitle>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    VALID WGS84 PARCEL COORDINATES
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-bold text-brand-accent-ink">
                  LIVE · {gisPreview?.total_valid_markers ?? summary.gis_valid_count}
                </span>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between pt-2">
                <div className="relative h-[225px] w-full overflow-hidden rounded-2xl border border-edge bg-canvas/80 p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                      <XAxis
                        type="number"
                        dataKey="lon"
                        domain={['dataMin', 'dataMax']}
                        hide
                      />
                      <YAxis
                        type="number"
                        dataKey="lat"
                        domain={['dataMin', 'dataMax']}
                        hide
                      />
                      <ZAxis range={[18, 18]} />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        contentStyle={{
                          borderRadius: '10px',
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--card)',
                          color: 'var(--foreground)',
                          fontSize: '11px',
                        }}
                        formatter={(_v, _n, props) => {
                          const pt = props?.payload as { property_id?: string; ward_no?: number } | undefined
                          return [pt?.property_id ?? '', `Ward ${pt?.ward_no ?? '—'}`]
                        }}
                      />
                      {gisScatterSeries.map((series) => (
                        <Scatter
                          key={series.status}
                          name={series.status}
                          data={series.points}
                          fill={series.color}
                          isAnimationActive={false}
                        />
                      ))}
                    </ScatterChart>
                  </ResponsiveContainer>

                  {gisPreview?.bounds && (
                    <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-edge bg-surface/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-ink">
                      {gisPreview.bounds.min_lat.toFixed(2)}–{gisPreview.bounds.max_lat.toFixed(2)}° N ·{' '}
                      {gisPreview.bounds.min_lon.toFixed(2)}–{gisPreview.bounds.max_lon.toFixed(2)}° E
                    </div>
                  )}
                </div>

                <Button
                  asChild
                  variant="outline"
                  className="mt-3 h-10 w-full border-edge bg-brand-accent-soft/45 font-semibold text-brand-accent-ink hover:bg-brand-accent-soft"
                >
                  <Link to="/app/gis">
                    <Maximize2 className="mr-2 h-3.5 w-3.5" />
                    Expand to GIS Workspace
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Bottom 3-Column Bento Row: Categories | Audit & Data Quality | Recent Findings */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Property Category Distribution */}
            <Card className="border-edge bg-surface shadow-xs lg:col-span-4">
              <CardHeader className="pb-2">
                <CardTitle className="font-brand text-base font-bold text-ink">
                  Property Category Distribution
                </CardTitle>
                <p className="text-xs text-ink-muted">
                  {summary.total_properties} registered parcels · click category to filter
                </p>
              </CardHeader>
              <CardContent className="space-y-3.5 pt-2">
                {summary.property_type_breakdown.map((row) => {
                  const pct = summary.total_properties
                    ? (row.total / summary.total_properties) * 100
                    : 0
                  const barColor =
                    row.property_type === 'Residential'
                      ? 'var(--ca-chart-1)'
                      : row.property_type === 'Commercial'
                        ? 'var(--ca-chart-2)'
                        : 'var(--ca-chart-4)'
                  return (
                    <button
                      key={row.property_type}
                      type="button"
                      onClick={() =>
                        navigate(
                          `/app/properties?property_type=${encodeURIComponent(row.property_type)}`
                        )
                      }
                      className="block w-full rounded-xl p-1.5 text-left transition-colors hover:bg-canvas"
                    >
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink">
                          {row.property_type}
                        </span>
                        <span className="font-mono font-bold text-ink">
                          {row.total}{' '}
                          <span className="font-normal text-ink-muted">
                            ({pct.toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </button>
                  )
                })}
              </CardContent>
            </Card>

            {/* Assessment & Data Quality Distribution */}
            <Card className="border-edge bg-surface shadow-xs lg:col-span-4">
              <CardHeader className="pb-2">
                <CardTitle className="font-brand text-base font-bold text-ink">
                  Assessment &amp; Data Quality
                </CardTitle>
                <p className="text-xs text-ink-muted">
                  Click any classification to open Audit Centre
                </p>
              </CardHeader>
              <CardContent className="space-y-4 pt-2">
                {/* Multi-segment Proportional Pill */}
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-canvas">
                  {ORDERED_STATUSES.map((status) => {
                    const val = summary.status_counts[status] ?? 0
                    const width = summary.total_properties
                      ? (val / summary.total_properties) * 100
                      : 0
                    return (
                      <div
                        key={status}
                        title={`${status}: ${val}`}
                        style={{
                          width: `${width}%`,
                          backgroundColor: AUDIT_STATUS_COLORS[status],
                        }}
                      />
                    )
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {ORDERED_STATUSES.map((status) => {
                    const val = summary.status_counts[status] ?? 0
                    const pct = summary.total_properties
                      ? (val / summary.total_properties) * 100
                      : 0
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          navigate(`/app/audit?audit_status=${encodeURIComponent(status)}`)
                        }
                        className="rounded-xl border border-edge bg-canvas/60 p-3 text-left transition-colors hover:border-brand-accent/50 hover:bg-brand-accent-soft/30"
                      >
                        <div className="flex items-center gap-1.5 font-medium text-ink">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: AUDIT_STATUS_COLORS[status] }}
                          />
                          <span className="truncate">{status}</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between">
                          <span className="font-mono text-lg font-bold text-ink">
                            {val}
                          </span>
                          <span
                            className="font-mono text-[11px] font-bold"
                            style={{ color: AUDIT_STATUS_COLORS[status] }}
                          >
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-edge px-3 py-2 text-xs text-ink-muted">
                  <span className="flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-brand-accent-ink" />
                    GIS Coordinate Coverage
                  </span>
                  <span className="font-mono font-bold text-ink">
                    {summary.gis_valid_count} / {summary.total_properties} valid
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Recent High-Priority Audit Findings */}
            <Card className="border-edge bg-surface shadow-xs lg:col-span-4">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="font-brand text-base font-bold text-ink">
                    Top Audit Findings
                  </CardTitle>
                  <p className="text-xs text-ink-muted">
                    Largest under-assessed tax gaps
                  </p>
                </div>
                <Link
                  to="/app/audit"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent-ink hover:underline"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent className="divide-y divide-edge pt-1">
                {recentFindings.map((item) => (
                  <button
                    key={item.property_id}
                    type="button"
                    onClick={() =>
                      navigate(`/app/gis?property=${encodeURIComponent(item.property_id)}`)
                    }
                    className="flex w-full items-start justify-between gap-2 py-2.5 text-left transition-colors hover:bg-canvas/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">
                          {item.property_id}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          Ward {item.ward_no ?? '—'} · {item.property_type}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <AuditStatusBadge status={item.audit_status} />
                        <AuditPriorityBadge priority={item.audit_priority} />
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono text-xs">
                      <div className="font-bold text-status-flagged-ink">
                        {formatSignedInr(item.tax_difference)}
                      </div>
                      <div className="text-[10px] text-ink-muted">
                        {formatPct(item.discrepancy_percentage, true)}
                      </div>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  )
}
