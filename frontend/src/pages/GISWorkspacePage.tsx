import { useCallback, useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Flame,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react'
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet'

import {
  AUDIT_STATUS_COLORS,
  AuditPriorityBadge,
  AuditStatusBadge,
  VerificationBadge,
} from '@/components/common/AuditStatusBadge'
import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
  formatDepreciationDecimalAsPct,
  formatInr,
  formatNumber,
  formatPct,
  formatSignedInr,
} from '@/lib/formatters'
import { fetchGisProperties, fetchPropertyDetail } from '@/services/api'
import type {
  AuditStatus,
  GisPropertiesResponse,
  GisPropertyMarker,
  PropertyDetail,
} from '@/types/property'

const DEFAULT_CENTER: [number, number] = [13.075, 80.225]

function FitBoundsHelper({
  bounds,
}: {
  bounds: GisPropertiesResponse['bounds']
}) {
  const map = useMap()
  useEffect(() => {
    if (!bounds) return
    const leafletBounds = L.latLngBounds(
      [bounds.min_lat, bounds.min_lon],
      [bounds.max_lat, bounds.max_lon]
    )
    map.fitBounds(leafletBounds, { padding: [36, 36], maxZoom: 14 })
  }, [bounds, map])
  return null
}

const TILE_LAYERS = {
  osm: {
    label: 'OpenStreetMap Street',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  light: {
    label: 'Esri Light Gray Canvas',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
} as const

export function GISWorkspacePage() {
  const [data, setData] = useState<GisPropertiesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [ward, setWard] = useState('all')
  const [propertyType, setPropertyType] = useState('all')
  const [auditStatus, setAuditStatus] = useState('all')
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [basemap, setBasemap] = useState<'osm' | 'light'>('osm')

  const [selectedMarker, setSelectedMarker] = useState<GisPropertyMarker | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<PropertyDetail | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const loadMarkers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchGisProperties({
        search: search || undefined,
        ward,
        property_type: propertyType,
        audit_status: auditStatus,
      })
      setData(res)
    } catch {
      setError('Unable to load spatial parcel markers from FastAPI (/api/gis/properties).')
    } finally {
      setLoading(false)
    }
  }, [search, ward, propertyType, auditStatus])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMarkers()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadMarkers])

  const openInspector = async (marker: GisPropertyMarker) => {
    setSelectedMarker(marker)
    setDrawerOpen(true)
    try {
      const detail = await fetchPropertyDetail(marker.property_id)
      setSelectedDetail(detail)
    } catch {
      setSelectedDetail(null)
    }
  }

  const heatmapMarkers = useMemo(() => {
    if (!showHeatmap || !data) return []
    return data.items.filter(
      (m) => m.audit_status === 'Under-assessed' || m.audit_status === 'Over-assessed'
    )
  }, [data, showHeatmap])

  const activeLayer = TILE_LAYERS[basemap]

  return (
    <AppShell
      title="GIS Intelligence Workspace"
      subtitle="Spatial inspection of valid demonstration coordinates (Assessment Year 2026) · Ward boundary polygons are not fabricated."
      defaultCollapsed
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={showHeatmap ? 'default' : 'outline'}
            onClick={() => setShowHeatmap((v) => !v)}
            className={
              showHeatmap
                ? 'h-9 bg-solar-orange text-pure-white hover:bg-solar-orange/90'
                : 'h-9 border-whisper-lavender bg-pure-white text-deep-violet-ink'
            }
          >
            <Flame className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {showHeatmap ? 'Discrepancy Halo: ON' : 'Discrepancy Halo'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setBasemap((b) => (b === 'light' ? 'osm' : 'light'))}
            className="h-9 border-whisper-lavender bg-pure-white text-deep-violet-ink"
          >
            <Layers className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {basemap === 'osm' ? 'Switch to Light Canvas' : 'Switch to OSM Street'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadMarkers()}
            className="h-9 border-whisper-lavender bg-pure-white text-deep-violet-ink"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {error && (
        <Alert variant="destructive" className="mb-4">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>GIS Layer Load Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Floating / Compact Control Strip */}
      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-whisper-lavender bg-pure-white p-3.5 shadow-xs lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-mist"
            aria-hidden="true"
          />
          <Input
            id="gis-search-input"
            name="gis-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find Property ID or ward..."
            aria-label="Search GIS properties"
            className="h-9 border-whisper-lavender bg-frost-grey/60 pl-9 text-xs"
          />
        </div>

        <div className="lg:col-span-2">
          <Select value={ward} onValueChange={setWard}>
            <SelectTrigger aria-label="GIS ward filter" className="h-9 w-full border-whisper-lavender text-xs">
              <SelectValue placeholder="All Wards" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Wards</SelectItem>
              {(data?.wards ?? []).map((w) => (
                <SelectItem key={w} value={String(w)}>
                  Ward {w}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-3">
          <Select value={propertyType} onValueChange={setPropertyType}>
            <SelectTrigger aria-label="GIS property type filter" className="h-9 w-full border-whisper-lavender text-xs">
              <SelectValue placeholder="All Property Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Property Types</SelectItem>
              {(data?.property_types ?? ['Residential', 'Commercial', 'Industrial']).map((pt) => (
                <SelectItem key={pt} value={pt}>
                  {pt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-3">
          <Select value={auditStatus} onValueChange={setAuditStatus}>
            <SelectTrigger aria-label="GIS status filter" className="h-9 w-full border-whisper-lavender text-xs">
              <SelectValue placeholder="All Audit Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Audit Statuses</SelectItem>
              <SelectItem value="Matched">Matched</SelectItem>
              <SelectItem value="Under-assessed">Under-assessed</SelectItem>
              <SelectItem value="Over-assessed">Over-assessed</SelectItem>
              <SelectItem value="Missing data">Missing data</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Map Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-whisper-lavender bg-pure-white shadow-sm">
        {loading && !data ? (
          <Skeleton className="h-[580px] w-full" />
        ) : (
          <div className="relative h-[580px] w-full">
            <MapContainer
              center={DEFAULT_CENTER}
              zoom={12}
              scrollWheelZoom
              className="z-0 h-full w-full"
            >
              <TileLayer
                url={activeLayer.url}
                attribution={activeLayer.attribution}
              />
              <FitBoundsHelper bounds={data?.bounds ?? null} />

              {heatmapMarkers.map((m) => (
                <CircleMarker
                  key={`halo-${m.property_id}`}
                  center={[m.latitude, m.longitude]}
                  radius={m.audit_status === 'Under-assessed' ? 18 : 14}
                  pathOptions={{
                    color: AUDIT_STATUS_COLORS[m.audit_status],
                    fillColor: AUDIT_STATUS_COLORS[m.audit_status],
                    fillOpacity: 0.18,
                    weight: 0,
                  }}
                />
              ))}

              {(data?.items ?? []).map((marker) => {
                const color =
                  AUDIT_STATUS_COLORS[marker.audit_status as AuditStatus] ?? '#475569'
                return (
                  <CircleMarker
                    key={marker.property_id}
                    center={[marker.latitude, marker.longitude]}
                    radius={marker.audit_priority === 'High' ? 7 : 5.5}
                    pathOptions={{
                      color: '#FFFFFF',
                      weight: 1.5,
                      fillColor: color,
                      fillOpacity: 0.9,
                    }}
                    eventHandlers={{
                      click: () => void openInspector(marker),
                    }}
                  >
                    <Popup>
                      <div className="min-w-[190px] space-y-1 font-sans text-xs">
                        <div className="font-mono font-bold text-deep-violet-ink">
                          {marker.property_id} · Ward {marker.ward_no ?? '—'}
                        </div>
                        <div className="text-slate-violet">
                          {marker.property_type} · {marker.construction_type}
                        </div>
                        <div>
                          Status: <strong>{marker.audit_status}</strong> ({marker.audit_priority})
                        </div>
                        <div>
                          Recorded: {formatInr(marker.recorded_tax)}
                        </div>
                        <div>
                          Estimated: {formatInr(marker.estimated_tax)}
                        </div>
                        <button
                          type="button"
                          onClick={() => void openInspector(marker)}
                          className="mt-1 font-semibold text-hyper-indigo underline"
                        >
                          Open Full Breakdown
                        </button>
                      </div>
                    </Popup>
                  </CircleMarker>
                )
              })}
            </MapContainer>

            {/* Bottom-left Semantic Legend & Valid GIS Count Pill */}
            <div className="pointer-events-auto absolute bottom-4 left-4 z-10 rounded-xl border border-whisper-lavender bg-pure-white/95 p-3 shadow-md backdrop-blur-xs">
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-deep-violet-ink">
                Audit Classification ({data?.total_valid_markers ?? 0} plotted
                {data && data.excluded_invalid_gis_count > 0
                  ? ` · ${data.excluded_invalid_gis_count} invalid excluded`
                  : ''}
                )
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-medium text-deep-violet-ink">
                {(Object.keys(AUDIT_STATUS_COLORS) as AuditStatus[]).map((status) => (
                  <div key={status} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: AUDIT_STATUS_COLORS[status] }}
                    />
                    <span>{status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Parcel Details Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full overflow-y-auto border-whisper-lavender bg-pure-white sm:max-w-md">
          <SheetHeader className="border-b border-whisper-lavender pb-4">
            <SheetTitle className="font-brand text-xl font-bold text-deep-violet-ink">
              {selectedMarker?.property_id ?? 'Parcel Details'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-violet">
              Ward {selectedMarker?.ward_no ?? '—'} · Demonstration Coordinates
            </SheetDescription>
          </SheetHeader>

          {selectedMarker && (
            <div className="space-y-4 p-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <AuditStatusBadge status={selectedMarker.audit_status} />
                <AuditPriorityBadge priority={selectedMarker.audit_priority} />
                <VerificationBadge status={selectedMarker.verification_status} />
              </div>

              <div className="rounded-xl border border-whisper-lavender bg-frost-grey/70 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-hyper-indigo">
                  <MapPin className="h-3.5 w-3.5" />
                  Location & Structure
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-violet">Coordinates:</span>{' '}
                    <span className="font-mono font-semibold">
                      {selectedMarker.latitude.toFixed(5)}, {selectedMarker.longitude.toFixed(5)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Built-up Area:</span>{' '}
                    <span className="font-mono font-semibold">
                      {formatNumber(selectedMarker.built_up_area_sqft)} sqft
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Type:</span>{' '}
                    <span className="font-semibold">{selectedMarker.property_type}</span>
                  </div>
                  <div>
                    <span className="text-slate-violet">Construction:</span>{' '}
                    <span className="font-semibold">{selectedMarker.construction_type}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-whisper-lavender p-3.5 space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase text-slate-violet">
                  Member 2 Tax Assessment
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-slate-violet">Recorded Tax</div>
                    <div className="font-mono text-sm font-bold text-deep-violet-ink">
                      {formatInr(selectedMarker.recorded_tax)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Estimated Tax</div>
                    <div className="font-mono text-sm font-bold text-hyper-indigo">
                      {formatInr(selectedMarker.estimated_tax)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Difference</div>
                    <div className="font-mono text-sm font-bold">
                      {formatSignedInr(selectedMarker.tax_difference)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-violet">Discrepancy %</div>
                    <div className="font-mono text-sm font-bold">
                      {formatPct(selectedMarker.discrepancy_percentage, true)}
                    </div>
                  </div>
                </div>
                {selectedDetail && (
                  <div className="border-t border-whisper-lavender pt-2 text-[11px] text-slate-violet">
                    Rate: ₹{selectedDetail.tax_rate?.toFixed(2) ?? '—'} · Multiplier:{' '}
                    {selectedDetail.construction_multiplier?.toFixed(2) ?? '—'}× · Depreciation:{' '}
                    {formatDepreciationDecimalAsPct(selectedDetail.depreciation_percentage)}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-whisper-lavender p-3.5">
                <div className="font-mono text-[11px] font-bold uppercase text-slate-violet">
                  Audit Finding Reason
                </div>
                <p className="mt-1 text-deep-violet-ink">{selectedMarker.audit_reason}</p>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  )
}
