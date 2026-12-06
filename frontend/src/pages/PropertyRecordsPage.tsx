import { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpDown,
  Download,
  MapPin,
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
  formatDepreciationDecimalAsPct,
  formatInr,
  formatNumber,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import { buildAuditExportUrl, fetchProperties, fetchPropertyDetail } from '@/services/api'
import type { PropertyDetail, PropertyListResponse, PropertySummary } from '@/types/property'

const STATUSES = ['all', 'Matched', 'Under-assessed', 'Over-assessed', 'Missing data']

export function PropertyRecordsPage() {
  const [data, setData] = useState<PropertyListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [ward, setWard] = useState('all')
  const [propertyType, setPropertyType] = useState('all')
  const [auditStatus, setAuditStatus] = useState('all')
  const [sortBy, setSortBy] = useState('property_id')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)

  const [selectedDetail, setSelectedDetail] = useState<PropertyDetail | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)

  const loadProperties = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetchProperties({
        search: search || undefined,
        ward,
        property_type: propertyType,
        audit_status: auditStatus,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        page_size: 12,
      })
      setData(response)
    } catch {
      setError('Unable to retrieve property records from FastAPI (/api/properties). Ensure backend is running.')
    } finally {
      setLoading(false)
    }
  }, [search, ward, propertyType, auditStatus, sortBy, sortDir, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProperties()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadProperties])

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(column)
      setSortDir('asc')
    }
    setPage(1)
  }

  const openPropertyDrawer = async (row: PropertySummary) => {
    setDrawerOpen(true)
    setDetailLoading(true)
    try {
      const detail = await fetchPropertyDetail(row.property_id)
      setSelectedDetail(detail)
    } catch {
      setSelectedDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const exportUrl = buildAuditExportUrl({
    search: search || undefined,
    ward,
    audit_status: auditStatus,
  })

  return (
    <AppShell
      title="Property Records Registry"
      subtitle="Searchable 500-parcel property tax roll backed by Member 2's live Python assessment & audit engine (Assessment Year 2026)."
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink hover:bg-soft-lavender/40"
          >
            <a href={exportUrl} download>
              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadProperties()}
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink hover:bg-soft-lavender/40"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {/* Filter & Search Bar */}
      <Card className="mb-5 border-whisper-lavender bg-pure-white shadow-xs">
        <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-mist"
              aria-hidden="true"
            />
            <Input
              id="properties-search-input"
              name="properties-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search Property ID (e.g. P0001), ward, construction type..."
              aria-label="Search property records"
              className="h-10 border-whisper-lavender bg-frost-grey/60 pl-9 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={ward}
              onValueChange={(value) => {
                setWard(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by ward" className="h-10 w-full border-whisper-lavender bg-pure-white">
                <SelectValue placeholder="All Wards" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Wards ({data?.wards.length ?? 20})</SelectItem>
                {(data?.wards ?? []).map((w) => (
                  <SelectItem key={w} value={String(w)}>
                    Ward {w}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={propertyType}
              onValueChange={(value) => {
                setPropertyType(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by property type" className="h-10 w-full border-whisper-lavender bg-pure-white">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {(data?.property_types ?? ['Residential', 'Commercial', 'Industrial']).map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              value={auditStatus}
              onValueChange={(value) => {
                setAuditStatus(value)
                setPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by audit status" className="h-10 w-full border-whisper-lavender bg-pure-white">
                <SelectValue placeholder="All Audit Statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === 'all' ? 'All Audit Statuses' : s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive" className="mb-5">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Backend API Unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Registry Table */}
      <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-whisper-lavender px-5 py-3.5">
          <div className="text-xs font-medium text-slate-violet">
            Showing{' '}
            <span className="font-mono font-bold text-deep-violet-ink">
              {data?.items.length ?? 0}
            </span>{' '}
            of{' '}
            <span className="font-mono font-bold text-deep-violet-ink">
              {data?.total ?? 0}
            </span>{' '}
            properties · Assessment Year 2026
          </div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-hyper-indigo">
            Click any row to inspect full calculation & audit details
          </span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-frost-grey/70 hover:bg-frost-grey/70">
                <TableHead className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('property_id')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet hover:text-deep-violet-ink"
                  >
                    Property ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('ward_no')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet hover:text-deep-violet-ink"
                  >
                    Ward <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  Type / Structure
                </TableHead>
                <TableHead className="px-4 py-3 text-right font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  Built-Up (sqft)
                </TableHead>
                <TableHead className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('recorded_tax')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet hover:text-deep-violet-ink"
                  >
                    Recorded Tax <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('estimated_tax')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet hover:text-deep-violet-ink"
                  >
                    Estimated Tax <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tax_difference')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet hover:text-deep-violet-ink"
                  >
                    Difference <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  Audit Status
                </TableHead>
                <TableHead className="px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  Priority
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading &&
                Array.from({ length: 8 }).map((_, idx) => (
                  <TableRow key={idx}>
                    {Array.from({ length: 9 }).map((__, cellIdx) => (
                      <TableCell key={cellIdx} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-full rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}

              {!loading && data?.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="px-4 py-10 text-center text-sm text-slate-violet">
                    No matching property records found. Adjust your filters and try again.
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                data?.items.map((item) => (
                  <TableRow
                    key={item.property_id}
                    onClick={() => void openPropertyDrawer(item)}
                    className="cursor-pointer transition-colors hover:bg-soft-lavender/20"
                  >
                    <TableCell className="px-4 py-3 font-mono text-xs font-bold text-deep-violet-ink">
                      <div className="flex items-center gap-1.5">
                        <span>{item.property_id}</span>
                        {!item.gis_valid && (
                          <span
                            title="Invalid or missing GIS coordinates — excluded from map"
                            className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                          >
                            No GIS
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 font-mono text-xs font-bold text-hyper-indigo">
                      {item.ward_no !== null ? `Ward ${item.ward_no}` : '—'}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs font-medium text-deep-violet-ink">
                      <div>{item.property_type ?? '—'}</div>
                      <div className="text-[11px] text-slate-violet">
                        {item.construction_type ?? '—'} · Age {item.building_age ?? '—'}y
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs text-slate-violet">
                      {formatNumber(item.built_up_area_sqft)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-deep-violet-ink">
                      {formatInr(item.recorded_tax)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-deep-violet-ink">
                      {formatInr(item.estimated_tax)}
                    </TableCell>
                    <TableCell
                      className={`px-4 py-3 text-right font-mono text-xs font-bold tabular-nums ${
                        (item.tax_difference ?? 0) > 0
                          ? 'text-[#E11D48]'
                          : (item.tax_difference ?? 0) < 0
                            ? 'text-[#D97706]'
                            : 'text-slate-violet'
                      }`}
                    >
                      {formatSignedInr(item.tax_difference)}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <AuditStatusBadge status={item.audit_status} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <AuditPriorityBadge priority={item.audit_priority} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-whisper-lavender px-5 py-3.5">
            <span className="font-mono text-xs text-slate-violet">
              Page {data.page} of {data.total_pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 border-whisper-lavender text-xs"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                className="h-8 border-whisper-lavender text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Right-side Property Assessment & Audit Detail Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full overflow-y-auto border-whisper-lavender bg-pure-white sm:max-w-lg">
          <SheetHeader className="border-b border-whisper-lavender pb-4">
            <SheetTitle className="font-brand text-xl font-bold text-deep-violet-ink">
              {selectedDetail?.property_id ?? 'Property Details'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-violet">
              Member 2 calculation breakdown & discrepancy audit · Assessment Year{' '}
              {selectedDetail?.assessment_year ?? 2026}
            </SheetDescription>
          </SheetHeader>

          {detailLoading && (
            <div className="space-y-3 p-4">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          )}

          {!detailLoading && selectedDetail && (
            <div className="space-y-5 p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <AuditStatusBadge status={selectedDetail.audit_status} />
                <AuditPriorityBadge priority={selectedDetail.audit_priority} />
                <VerificationBadge status={selectedDetail.verification_status} />
              </div>

              <div className="rounded-xl border border-whisper-lavender bg-frost-grey/70 p-4">
                <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-hyper-indigo">
                  Tax Assessment Formula Breakdown
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-violet">Built-Up Tax Area</div>
                    <div className="font-mono font-bold text-deep-violet-ink">
                      {formatNumber(selectedDetail.built_up_area_sqft)} sqft
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Base Rate (per sqft)</div>
                    <div className="font-mono font-bold text-deep-violet-ink">
                      {selectedDetail.tax_rate !== null
                        ? `₹${selectedDetail.tax_rate.toFixed(2)}`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Construction Multiplier</div>
                    <div className="font-mono font-bold text-deep-violet-ink">
                      {selectedDetail.construction_multiplier !== null
                        ? `${selectedDetail.construction_multiplier.toFixed(2)}× (${selectedDetail.construction_type})`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Age Depreciation</div>
                    <div className="font-mono font-bold text-deep-violet-ink">
                      {formatDepreciationDecimalAsPct(selectedDetail.depreciation_percentage)}{' '}
                      ({selectedDetail.building_age ?? '—'} yrs)
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-whisper-lavender pt-3">
                  <div>
                    <div className="text-[11px] text-slate-violet">Recorded Tax</div>
                    <div className="font-mono text-sm font-bold text-deep-violet-ink">
                      {formatInr(selectedDetail.recorded_tax)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-violet">Estimated Tax</div>
                    <div className="font-mono text-sm font-bold text-hyper-indigo">
                      {formatInr(selectedDetail.estimated_tax)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-violet">Difference</div>
                    <div className="font-mono text-sm font-bold text-deep-violet-ink">
                      {formatSignedInr(selectedDetail.tax_difference)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-whisper-lavender p-4">
                <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  Discrepancy Diagnosis
                </div>
                <p className="text-xs font-medium text-deep-violet-ink">
                  {selectedDetail.audit_reason}
                </p>
                <div className="mt-2 font-mono text-xs text-slate-violet">
                  Discrepancy %: {formatPct(selectedDetail.discrepancy_percentage, true)}
                </div>
                {selectedDetail.assessor_notes && (
                  <div className="mt-2 rounded-lg bg-frost-grey p-2.5 text-xs text-deep-violet-ink">
                    <span className="font-semibold">Assessor Notes:</span>{' '}
                    {selectedDetail.assessor_notes}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-whisper-lavender p-4 text-xs">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-violet">
                  <MapPin className="h-3.5 w-3.5 text-hyper-indigo" />
                  Spatial & Physical Attributes (Demonstration Coordinates)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-slate-violet">Ward:</span>{' '}
                    <span className="font-mono font-semibold">
                      {selectedDetail.ward_no ?? '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Usage:</span>{' '}
                    <span className="font-semibold">{selectedDetail.usage_type ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Area (sqft):</span>{' '}
                    <span className="font-mono">{formatNumber(selectedDetail.area_sqft)}</span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Land (sqft):</span>{' '}
                    <span className="font-mono">{formatNumber(selectedDetail.land_area_sqft)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-violet">Coordinates:</span>{' '}
                    <span className="font-mono">
                      {selectedDetail.gis_valid &&
                      selectedDetail.latitude !== null &&
                      selectedDetail.longitude !== null
                        ? `${selectedDetail.latitude.toFixed(6)}, ${selectedDetail.longitude.toFixed(6)}`
                        : 'Excluded (invalid or missing coordinates)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  )
}
