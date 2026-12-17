import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  BarChart3,
  Calculator,
  Compass,
  Flame,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip as LeafletTooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { Link, useSearchParams } from 'react-router-dom'

import {
  AuditPriorityBadge,
  AuditStatusBadge,
  VerificationBadge,
} from '@/components/common/AuditStatusBadge'
import { AUDIT_STATUS_COLORS } from '@/lib/statusColors'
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
import { usePreferences } from '@/hooks/usePreferences'
import { fetchGisProperties, fetchPropertyDetail } from '@/services/api'
import type {
  AuditStatus,
  GisPropertiesResponse,
  GisPropertyMarker,
  PropertyDetail,
} from '@/types/property'

const DEFAULT_CENTER: [number, number] = [13.075, 80.225]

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

interface SpatialCluster {
  id: string
  count: number
  lat: number
  lon: number
  dominantStatus: AuditStatus
  underCount: number
  bounds: [[number, number], [number, number]]
  sampleMarkers: GisPropertyMarker[]
}

interface WardCentroidSummary {
  ward_no: number
  count: number
  underCount: number
  overCount: number
  potentialAddTax: number
  lat: number
  lon: number
}

function buildSpatialClusters(
  markers: GisPropertyMarker[],
  zoom: number
): SpatialCluster[] {
  // Grid cell width scales smoothly by zoom level; above zoom 14 render individual markers.
  const cellDeg = zoom <= 11 ? 0.045 : zoom === 12 ? 0.025 : zoom === 13 ? 0.013 : 0.006
  const buckets = new Map<string, GisPropertyMarker[]>()

  for (const m of markers) {
    const gx = Math.floor(m.latitude / cellDeg)
    const gy = Math.floor(m.longitude / cellDeg)
    const key = `${gx}:${gy}`
    const arr = buckets.get(key)
    if (arr) {
      arr.push(m)
    } else {
      buckets.set(key, [m])
    }
  }

  const clusters: SpatialCluster[] = []
  buckets.forEach((items, key) => {
    let latSum = 0
    let lonSum = 0
    let minLat = 90
    let maxLat = -90
    let minLon = 180
    let maxLon = -180
    const statusCounts: Record<AuditStatus, number> = {
      Matched: 0,
      'Under-assessed': 0,
      'Over-assessed': 0,
      'Missing data': 0,
    }
    for (const item of items) {
      latSum += item.latitude
      lonSum += item.longitude
      if (item.latitude < minLat) minLat = item.latitude
      if (item.latitude > maxLat) maxLat = item.latitude
      if (item.longitude < minLon) minLon = item.longitude
      if (item.longitude > maxLon) maxLon = item.longitude
      statusCounts[item.audit_status] = (statusCounts[item.audit_status] ?? 0) + 1
    }

    let dominant: AuditStatus = 'Matched'
    if (statusCounts['Under-assessed'] > 0 && statusCounts['Under-assessed'] >= statusCounts.Matched * 0.35) {
      dominant = 'Under-assessed'
    } else if (statusCounts['Over-assessed'] > statusCounts.Matched) {
      dominant = 'Over-assessed'
    } else if (statusCounts['Missing data'] > statusCounts.Matched) {
      dominant = 'Missing data'
    }

    clusters.push({
      id: key,
      count: items.length,
      lat: latSum / items.length,
      lon: lonSum / items.length,
      dominantStatus: dominant,
      underCount: statusCounts['Under-assessed'],
      bounds: [
        [minLat, minLon],
        [maxLat, maxLon],
      ],
      sampleMarkers: items,
    })
  })

  return clusters
}

function makeClusterIcon(count: number, status: AuditStatus, highContrast: boolean) {
  const bg = AUDIT_STATUS_COLORS[status] ?? '#18181B'
  const size = count >= 80 ? 44 : count >= 25 ? 38 : 32
  const ring = highContrast ? '3px solid #18181B' : '2.5px solid #FFFFFF'
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;border:${ring};box-shadow:0 6px 16px rgba(24,24,27,0.32);">${count}</div>`,
    className: 'civic-cluster-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function MapViewportController({
  bounds,
  flyTarget,
  resetSignal,
  onZoomChange,
  mapRef,
}: {
  bounds: GisPropertiesResponse['bounds']
  flyTarget: { lat: number; lon: number; zoom: number; nonce: number } | null
  resetSignal: number
  onZoomChange: (zoom: number) => void
  mapRef: React.MutableRefObject<L.Map | null>
}) {
  const map = useMap()
  const { preferences } = usePreferences()
  const didInitialFit = useRef(false)

  useEffect(() => {
    mapRef.current = map
    onZoomChange(map.getZoom())
  }, [map, mapRef, onZoomChange])

  useMapEvents({
    zoomend: () => {
      onZoomChange(map.getZoom())
    },
  })

  useEffect(() => {
    if (!bounds || didInitialFit.current) return
    const leafletBounds = L.latLngBounds(
      [bounds.min_lat, bounds.min_lon],
      [bounds.max_lat, bounds.max_lon]
    )
    map.fitBounds(leafletBounds, { padding: [48, 48], maxZoom: 13 })
    didInitialFit.current = true
  }, [bounds, map])

  useEffect(() => {
    if (!bounds || resetSignal === 0) return
    const leafletBounds = L.latLngBounds(
      [bounds.min_lat, bounds.min_lon],
      [bounds.max_lat, bounds.max_lon]
    )
    if (preferences.reduceMotion) {
      map.fitBounds(leafletBounds, { padding: [48, 48], maxZoom: 13, animate: false })
    } else {
      map.flyToBounds(leafletBounds, { padding: [48, 48], maxZoom: 13, duration: 0.65 })
    }
  }, [bounds, map, preferences.reduceMotion, resetSignal])

  useEffect(() => {
    if (!flyTarget) return
    if (preferences.reduceMotion) {
      map.setView([flyTarget.lat, flyTarget.lon], flyTarget.zoom, { animate: false })
    } else {
      map.flyTo([flyTarget.lat, flyTarget.lon], flyTarget.zoom, { duration: 0.65 })
    }
  }, [flyTarget, map, preferences.reduceMotion])

  return null
}

const STATUS_PILLS = [
  'all',
  'Matched',
  'Under-assessed',
  'Over-assessed',
  'Missing data',
] as const

export function GISWorkspacePage() {
  const { preferences } = usePreferences()
  const [searchParams] = useSearchParams()
  const mapStageRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)

  const [data, setData] = useState<GisPropertiesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState(() => searchParams.get('property') ?? searchParams.get('search') ?? '')
  const [ward, setWard] = useState(() => searchParams.get('ward') ?? 'all')
  const [propertyType, setPropertyType] = useState(() => searchParams.get('property_type') ?? 'all')
  const [auditStatus, setAuditStatus] = useState(() => searchParams.get('audit_status') ?? 'all')

  const [basemap, setBasemap] = useState<'osm' | 'light'>('osm')
  const [tileError, setTileError] = useState(false)
  const [enableClustering, setEnableClustering] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showWardCentroids, setShowWardCentroids] = useState(false)
  const [layersOpen, setLayersOpen] = useState(false)
  const [wardPanelOpen, setWardPanelOpen] = useState(false)
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false)

  const [currentZoom, setCurrentZoom] = useState(12)
  const [resetNonce, setResetNonce] = useState(0)
  const [flyTarget, setFlyTarget] = useState<{
    lat: number
    lon: number
    zoom: number
    nonce: number
  } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const [selectedMarker, setSelectedMarker] = useState<GisPropertyMarker | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<PropertyDetail | null>(null)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const didSelectInitialParam = useRef(false)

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

  const openInspector = useCallback(async (marker: GisPropertyMarker, zoomTo = true) => {
    setSelectedMarker(marker)
    if (window.innerWidth < 1280) {
      setMobileDrawerOpen(true)
    }
    if (zoomTo) {
      setFlyTarget({
        lat: marker.latitude,
        lon: marker.longitude,
        zoom: 16,
        nonce: Date.now(),
      })
    }
    try {
      const detail = await fetchPropertyDetail(marker.property_id)
      setSelectedDetail(detail)
    } catch {
      setSelectedDetail(null)
    }
  }, [])

  useEffect(() => {
    const requestedProp = searchParams.get('property')
    if (requestedProp && data?.items.length && !didSelectInitialParam.current) {
      const match = data.items.find(
        (m) => m.property_id.toLowerCase() === requestedProp.toLowerCase()
      )
      if (match) {
        didSelectInitialParam.current = true
        void Promise.resolve().then(() => openInspector(match, true))
      }
    }
  }, [data, openInspector, searchParams])

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
      window.setTimeout(() => mapInstanceRef.current?.invalidateSize(), 150)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = async () => {
    const el = mapStageRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // ignore unsupported fullscreen environments cleanly
    }
  }

  const wardSummaries = useMemo<WardCentroidSummary[]>(() => {
    if (!data) return []
    const byWard = new Map<number, GisPropertyMarker[]>()
    for (const m of data.items) {
      if (m.ward_no === null) continue
      const arr = byWard.get(m.ward_no)
      if (arr) arr.push(m)
      else byWard.set(m.ward_no, [m])
    }
    const list: WardCentroidSummary[] = []
    byWard.forEach((items, wardNo) => {
      let lat = 0
      let lon = 0
      let under = 0
      let over = 0
      let addTax = 0
      for (const item of items) {
        lat += item.latitude
        lon += item.longitude
        if (item.audit_status === 'Under-assessed') {
          under += 1
          addTax += Math.max(0, item.tax_difference ?? 0)
        } else if (item.audit_status === 'Over-assessed') {
          over += 1
        }
      }
      list.push({
        ward_no: wardNo,
        count: items.length,
        underCount: under,
        overCount: over,
        potentialAddTax: Math.round(addTax * 100) / 100,
        lat: lat / items.length,
        lon: lon / items.length,
      })
    })
    return list.sort((a, b) => b.potentialAddTax - a.potentialAddTax)
  }, [data])

  const shouldShowClusters = enableClustering && currentZoom < 14 && (data?.items.length ?? 0) > 18

  const clusters = useMemo(() => {
    if (!shouldShowClusters || !data) return []
    return buildSpatialClusters(data.items, currentZoom)
  }, [data, currentZoom, shouldShowClusters])

  const heatmapMarkers = useMemo(() => {
    if (!showHeatmap || !data) return []
    return data.items.filter(
      (m) => m.audit_status === 'Under-assessed' || m.audit_status === 'Over-assessed'
    )
  }, [data, showHeatmap])

  const quickSearchSuggestions = useMemo(() => {
    if (!data || !search.trim()) return []
    const q = search.trim().toLowerCase()
    return data.items
      .filter(
        (m) =>
          m.property_id.toLowerCase().includes(q) ||
          (m.ward_no !== null && `ward ${m.ward_no}`.includes(q))
      )
      .slice(0, 6)
  }, [data, search])

  const activeLayer = TILE_LAYERS[basemap]
  const activeLayerCount =
    1 +
    (enableClustering ? 1 : 0) +
    (showHeatmap ? 1 : 0) +
    (showWardCentroids ? 1 : 0)

  const renderInspectorBody = (marker: GisPropertyMarker) => {
    const rec = marker.recorded_tax ?? 0
    const est = marker.estimated_tax ?? 0
    const maxTax = Math.max(rec, est, 1)
    const recWidthPct = Math.round((rec / maxTax) * 100)
    const estWidthPct = Math.round((est / maxTax) * 100)

    return (
      <div className="space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <AuditStatusBadge status={marker.audit_status} />
          <AuditPriorityBadge priority={marker.audit_priority} />
          <VerificationBadge status={marker.verification_status} />
        </div>

        <div className="font-mono text-[11px] text-ink-muted">
          {marker.latitude.toFixed(5)}° N, {marker.longitude.toFixed(5)}° E ·{' '}
          {marker.property_type ?? '—'} · {marker.construction_type ?? '—'}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-edge bg-canvas/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase text-ink-muted">
              Recorded Tax
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-ink">
              {formatInr(marker.recorded_tax)}
            </div>
          </div>
          <div className="rounded-xl border border-edge bg-canvas/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase text-brand-accent-ink">
              Estimated Tax
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-brand-accent-ink">
              {formatInr(marker.estimated_tax)}
            </div>
          </div>
          <div className="rounded-xl border border-status-flagged/25 bg-status-flagged-bg/45 p-2.5">
            <div className="text-[10px] font-semibold uppercase text-status-flagged-ink">
              Tax Difference
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-status-flagged-ink">
              {formatSignedInr(marker.tax_difference)}
            </div>
          </div>
          <div className="rounded-xl border border-edge bg-canvas/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase text-ink-muted">
              Built-Up Area
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-ink">
              {formatNumber(marker.built_up_area_sqft)} sqft
            </div>
          </div>
        </div>

        {/* Recorded vs Estimated Visual Comparison */}
        <div className="space-y-2 rounded-xl border border-edge p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-ink">Assessment Comparison</span>
            <span className="font-mono font-bold text-brand-accent-ink">
              {formatPct(marker.discrepancy_percentage, true)}
            </span>
          </div>
          <div className="space-y-1.5 text-[10px]">
            <div className="flex items-center gap-2">
              <span className="w-16 text-ink-muted">Recorded</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                <div
                  className="h-full rounded-full bg-[var(--ca-chart-4)]"
                  style={{ width: `${recWidthPct}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-ink-muted">Estimated</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${estWidthPct}%`,
                    backgroundColor:
                      AUDIT_STATUS_COLORS[marker.audit_status] ?? '#B87333',
                  }}
                />
              </div>
            </div>
          </div>
          {selectedDetail && (
            <div className="border-t border-edge pt-1.5 font-mono text-[10px] text-ink-muted">
              Rate ₹{selectedDetail.tax_rate?.toFixed(2) ?? '—'} · Mult{' '}
              {selectedDetail.construction_multiplier?.toFixed(2) ?? '—'}× · Dep{' '}
              {formatDepreciationDecimalAsPct(selectedDetail.depreciation_percentage)}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-status-pending/25 bg-status-pending-bg/50 p-3">
          <div className="font-mono text-[10px] font-bold uppercase text-status-pending-ink">
            Automated Audit Finding
          </div>
          <p className="mt-1 text-ink">{marker.audit_reason}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            asChild
            size="sm"
            className="h-9 bg-brand-accent text-xs font-semibold text-brand-accent-fg hover:opacity-90"
          >
            <Link to={`/app/assessments?property=${encodeURIComponent(marker.property_id)}`}>
              <Calculator className="mr-1.5 h-3.5 w-3.5" />
              Tax Studio
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-9 border-edge text-xs font-semibold text-ink"
          >
            <Link to={`/app/audit?search=${encodeURIComponent(marker.property_id)}`}>
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
              Audit Queue
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <AppShell
      title="GIS Intelligence Workspace"
      subtitle="Interactive spatial parcel clustering, discrepancy thermal halos & ward telemetry · Demonstration EPSG:4326 points (no fabricated polygons)."
      defaultCollapsed
      fullBleed
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={wardPanelOpen ? 'default' : 'outline'}
            onClick={() => setWardPanelOpen((v) => !v)}
            className={
              wardPanelOpen
                ? 'h-9 bg-brand-accent text-brand-accent-fg hover:opacity-90'
                : 'h-9 border-edge bg-surface text-ink'
            }
          >
            <BarChart3 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Ward Spatial Analysis
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadMarkers()}
            className="h-9 border-edge bg-surface text-ink"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {error && (
        <div className="px-4 pt-3 sm:px-6">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>GIS Layer Load Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      {/* Full-Height Map Stage */}
      <div
        ref={mapStageRef}
        className="relative h-[calc(100dvh-84px)] min-h-[620px] w-full overflow-hidden bg-canvas"
      >
        {loading && !data ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <MapContainer
            center={DEFAULT_CENTER}
            zoom={12}
            zoomControl={false}
            scrollWheelZoom
            className="z-0 h-full w-full"
          >
            <TileLayer
              key={basemap}
              url={activeLayer.url}
              attribution={activeLayer.attribution}
              eventHandlers={{
                tileerror: () => setTileError(true),
                tileload: () => setTileError(false),
              }}
            />
            <MapViewportController
              bounds={data?.bounds ?? null}
              flyTarget={flyTarget}
              resetSignal={resetNonce}
              onZoomChange={setCurrentZoom}
              mapRef={mapInstanceRef}
            />

            {/* Layer 1: Discrepancy Thermal Halos */}
            {heatmapMarkers.map((m) => {
              const gap = Math.abs(m.tax_difference ?? 0)
              const baseR = m.audit_status === 'Under-assessed' ? 16 : 12
              const scaledR = Math.min(34, baseR + Math.sqrt(gap) * 0.25)
              return (
                <CircleMarker
                  key={`heat-${m.property_id}`}
                  center={[m.latitude, m.longitude]}
                  radius={scaledR}
                  pathOptions={{
                    color: m.audit_status === 'Under-assessed' ? '#E11D48' : '#D97706',
                    fillColor: m.audit_status === 'Under-assessed' ? '#E11D48' : '#D97706',
                    fillOpacity: 0.2,
                    weight: 0,
                  }}
                />
              )
            })}

            {/* Layer 2: Computed Ward Centroid Summary Rings (explicitly non-boundary centroids) */}
            {showWardCentroids &&
              wardSummaries.map((w) => (
                <CircleMarker
                  key={`ward-centroid-${w.ward_no}`}
                  center={[w.lat, w.lon]}
                  radius={18 + Math.min(18, w.underCount * 1.5)}
                  pathOptions={{
                    color: 'var(--ca-brand-accent)',
                    dashArray: '4 4',
                    weight: 2,
                    fillColor: 'var(--ca-brand-highlight)',
                    fillOpacity: 0.24,
                  }}
                  eventHandlers={{
                    click: () => {
                      setWard(String(w.ward_no))
                      setFlyTarget({ lat: w.lat, lon: w.lon, zoom: 14, nonce: Date.now() })
                    },
                  }}
                >
                  <LeafletTooltip direction="top" opacity={0.95}>
                    <div className="font-mono text-[11px]">
                      <strong>Ward {w.ward_no} Centroid</strong> (Computed)
                      <br />
                      {w.count} parcels · {w.underCount} under-assessed
                    </div>
                  </LeafletTooltip>
                </CircleMarker>
              ))}

            {/* Layer 3A: Spatial Clusters at zoom < 14 OR Layer 3B: Individual Property Pins */}
            {shouldShowClusters
              ? clusters.map((cluster) =>
                  cluster.count === 1 ? (
                    (() => {
                      const marker = cluster.sampleMarkers[0]
                      const color = AUDIT_STATUS_COLORS[marker.audit_status] ?? '#475569'
                      const selected = selectedMarker?.property_id === marker.property_id
                      return (
                        <CircleMarker
                          key={marker.property_id}
                          center={[marker.latitude, marker.longitude]}
                          radius={
                            selected
                              ? 10
                              : preferences.highContrastMarkers
                                ? 8
                                : 6.5
                          }
                          pathOptions={{
                            color: selected ? 'var(--ca-brand-accent)' : preferences.highContrastMarkers ? '#18181B' : '#FFFFFF',
                            weight: selected ? 3 : 1.75,
                            fillColor: color,
                            fillOpacity: 0.95,
                          }}
                          eventHandlers={{
                            click: () => void openInspector(marker, true),
                          }}
                        />
                      )
                    })()
                  ) : (
                    <Marker
                      key={`cluster-${cluster.id}`}
                      position={[cluster.lat, cluster.lon]}
                      icon={makeClusterIcon(
                        cluster.count,
                        cluster.dominantStatus,
                        preferences.highContrastMarkers
                      )}
                      eventHandlers={{
                        click: () => {
                          mapInstanceRef.current?.flyToBounds(cluster.bounds, {
                            padding: [60, 60],
                            maxZoom: 15,
                            duration: preferences.reduceMotion ? 0 : 0.55,
                          })
                        },
                      }}
                    >
                      <LeafletTooltip direction="top">
                        <span className="font-mono text-[11px]">
                          Cluster: {cluster.count} parcels ({cluster.underCount} under-assessed) — Click to zoom
                        </span>
                      </LeafletTooltip>
                    </Marker>
                  )
                )
              : (data?.items ?? []).map((marker) => {
                  const color =
                    AUDIT_STATUS_COLORS[marker.audit_status as AuditStatus] ?? '#475569'
                  const selected = selectedMarker?.property_id === marker.property_id
                  return (
                    <CircleMarker
                      key={marker.property_id}
                      center={[marker.latitude, marker.longitude]}
                      radius={
                        selected
                          ? 9.5
                          : preferences.highContrastMarkers
                            ? 7.5
                            : marker.audit_priority === 'High'
                              ? 6.5
                              : 5.5
                      }
                      pathOptions={{
                        color: selected
                          ? 'var(--ca-brand-accent)'
                          : preferences.highContrastMarkers
                            ? '#18181B'
                            : '#FFFFFF',
                        weight: selected ? 3 : 1.5,
                        fillColor: color,
                        fillOpacity: 0.92,
                      }}
                      eventHandlers={{
                        click: () => void openInspector(marker, true),
                      }}
                    />
                  )
                })}

            {/* Concentric Brand Selection Ring around active selected parcel */}
            {selectedMarker && (
              <CircleMarker
                center={[selectedMarker.latitude, selectedMarker.longitude]}
                radius={22}
                pathOptions={{
                  color: 'var(--ca-brand-accent)',
                  weight: 2.5,
                  fillColor: 'var(--ca-brand-highlight)',
                  fillOpacity: 0.28,
                }}
              />
            )}
          </MapContainer>
        )}

        {/* ================================================================= */}
        {/* FLOATING TOP-LEFT HUD TOOLBAR (Search + Status Pills + Layers)    */}
        {/* ================================================================= */}
        <div className="pointer-events-none absolute top-4 right-4 left-4 z-10 flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto relative w-full max-w-[660px] rounded-2xl border border-edge bg-surface/95 p-3 shadow-lg backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              {/* Search + Instant Typeahead Zoom */}
              <div className="relative min-w-[200px] flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="gis-search-input"
                  name="gis-search"
                  value={search}
                  onFocus={() => setSearchSuggestionsOpen(true)}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setSearchSuggestionsOpen(true)
                  }}
                  placeholder="Zoom to Property ID (e.g. P0001) or Ward..."
                  aria-label="Search GIS properties"
                  className="h-9 border-edge bg-canvas/80 pl-9 pr-8 text-xs text-ink"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch('')
                      setSearchSuggestionsOpen(false)
                    }}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {searchSuggestionsOpen && quickSearchSuggestions.length > 0 && (
                  <div className="absolute top-10 left-0 z-30 w-full overflow-hidden rounded-xl border border-edge bg-surface shadow-xl">
                    {quickSearchSuggestions.map((m) => (
                      <button
                        key={m.property_id}
                        type="button"
                        onClick={() => {
                          setSearchSuggestionsOpen(false)
                          void openInspector(m, true)
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-brand-accent-soft/35"
                      >
                        <span className="font-mono font-bold text-ink">
                          {m.property_id} · Ward {m.ward_no}
                        </span>
                        <AuditStatusBadge status={m.audit_status} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                variant={showHeatmap ? 'default' : 'outline'}
                onClick={() => setShowHeatmap((v) => !v)}
                className={
                  showHeatmap
                    ? 'h-9 bg-brand-accent px-3 text-xs font-semibold text-brand-accent-fg hover:opacity-90'
                    : 'h-9 border-edge bg-surface px-3 text-xs font-semibold text-ink'
                }
              >
                <Flame className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Heatmap
              </Button>

              <div className="relative">
                <Button
                  type="button"
                  size="sm"
                  variant={layersOpen ? 'default' : 'outline'}
                  onClick={() => setLayersOpen((v) => !v)}
                  className={
                    layersOpen
                      ? 'h-9 bg-primary px-3 text-xs font-semibold text-primary-foreground'
                      : 'h-9 border-edge bg-surface px-3 text-xs font-semibold text-ink'
                  }
                >
                  <Layers className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Layers ({activeLayerCount})
                </Button>

                {layersOpen && (
                  <div className="absolute right-0 top-11 z-30 w-64 rounded-2xl border border-edge bg-surface p-3.5 text-xs shadow-xl">
                    <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase text-brand-accent-ink">
                      <span>Map Layers</span>
                      <span>{activeLayerCount} Active</span>
                    </div>
                    <div className="space-y-2">
                      <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:bg-canvas">
                        <span className="font-medium text-ink">Marker Clusters</span>
                        <input
                          type="checkbox"
                          checked={enableClustering}
                          onChange={(e) => setEnableClustering(e.target.checked)}
                          className="h-4 w-4 accent-[var(--ca-brand-accent)]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:bg-canvas">
                        <span className="font-medium text-ink">
                          Discrepancy Halos (Visual)
                        </span>
                        <input
                          type="checkbox"
                          checked={showHeatmap}
                          onChange={(e) => setShowHeatmap(e.target.checked)}
                          className="h-4 w-4 accent-[var(--ca-brand-accent)]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:bg-canvas">
                        <span className="font-medium text-ink">
                          Ward Centroids (No Boundaries)
                        </span>
                        <input
                          type="checkbox"
                          checked={showWardCentroids}
                          onChange={(e) => setShowWardCentroids(e.target.checked)}
                          className="h-4 w-4 accent-[var(--ca-brand-accent)]"
                        />
                      </label>
                      <div className="border-t border-edge pt-2">
                        <div className="mb-1 text-[10px] font-bold uppercase text-ink-muted">
                          Basemap Tile Source
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBasemap('osm')}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                              basemap === 'osm'
                                ? 'border-brand-accent bg-brand-accent-soft text-ink'
                                : 'border-edge text-ink-muted'
                            }`}
                          >
                            OSM Street
                          </button>
                          <button
                            type="button"
                            onClick={() => setBasemap('light')}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                              basemap === 'light'
                                ? 'border-brand-accent bg-brand-accent-soft text-ink'
                                : 'border-edge text-ink-muted'
                            }`}
                          >
                            Light Canvas
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Second HUD Row: Status Quick Pills + Ward/Category Dropdowns */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {STATUS_PILLS.map((status) => {
                  const active = auditStatus === status
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAuditStatus(status)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-canvas text-ink-muted hover:text-ink'
                      }`}
                    >
                      {status === 'all' ? 'All' : status}
                    </button>
                  )
                })}
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                <Select value={ward} onValueChange={setWard}>
                  <SelectTrigger
                    aria-label="GIS ward filter"
                    className="h-7 w-[112px] border-edge bg-surface text-[11px]"
                  >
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

                <Select value={propertyType} onValueChange={setPropertyType}>
                  <SelectTrigger
                    aria-label="GIS property type filter"
                    className="h-7 w-[124px] border-edge bg-surface text-[11px]"
                  >
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {(data?.property_types ?? ['Residential', 'Commercial', 'Industrial']).map(
                      (pt) => (
                        <SelectItem key={pt} value={pt}>
                          {pt}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* FLOATING RIGHT-HAND PARCEL INSPECTOR HUD (Desktop xl+)            */}
          {/* ================================================================= */}
          {selectedMarker && (
            <div className="pointer-events-auto hidden w-[350px] rounded-2xl border border-edge bg-surface/95 p-4 shadow-xl backdrop-blur-md xl:block">
              <div className="mb-3 flex items-start justify-between gap-2 border-b border-edge pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-ink">
                      {selectedMarker.property_id}
                    </span>
                    <span className="rounded bg-brand-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-brand-accent-ink">
                      WARD {selectedMarker.ward_no ?? '—'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close floating inspector"
                  onClick={() => setSelectedMarker(null)}
                  className="rounded-lg p-1 text-ink-muted hover:bg-canvas hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderInspectorBody(selectedMarker)}
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* FLOATING WARD SPATIAL ANALYSIS PANEL (Collapsible Drawer)         */}
        {/* ================================================================= */}
        {wardPanelOpen && (
          <div className="pointer-events-auto absolute top-32 left-4 z-10 max-h-[360px] w-72 overflow-y-auto rounded-2xl border border-edge bg-surface/95 p-3.5 shadow-xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-brand-accent-ink">
                  Ward Spatial Summary
                </div>
                <div className="text-[10px] text-ink-muted">
                  Computed centroids · click to focus ward
                </div>
              </div>
              <button
                type="button"
                aria-label="Close ward panel"
                onClick={() => setWardPanelOpen(false)}
                className="text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {wardSummaries.map((w) => (
                <button
                  key={w.ward_no}
                  type="button"
                  onClick={() => {
                    setWard(String(w.ward_no))
                    setFlyTarget({ lat: w.lat, lon: w.lon, zoom: 14, nonce: Date.now() })
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    ward === String(w.ward_no)
                      ? 'border-brand-accent bg-brand-accent-soft/45'
                      : 'border-edge bg-canvas/50 hover:bg-brand-accent-soft/25'
                  }`}
                >
                  <div>
                    <div className="font-mono font-bold text-ink">
                      Ward {w.ward_no}
                    </div>
                    <div className="text-[10px] text-ink-muted">
                      {w.count} parcels · {w.underCount} under-assessed
                    </div>
                  </div>
                  <div className="font-mono text-[11px] font-bold text-status-flagged-ink">
                    +{formatInr(w.potentialAddTax, 0)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* BOTTOM-LEFT SEMANTIC LEGEND + EPSG:4326                           */}
        {/* ================================================================= */}
        {tileError && (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-20 left-4 z-10 max-w-xs rounded-xl border border-status-pending/40 bg-status-pending-bg/95 px-3 py-2 text-[11px] font-medium text-status-pending-ink shadow-md"
          >
            Basemap tiles could not be loaded (offline or blocked CDN). Spatial parcel markers and audit layers remain interactive.
          </div>
        )}

        {!loading && !error && data && data.items.length === 0 && (
          <div
            role="status"
            className="pointer-events-auto absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-edge bg-surface/95 p-5 text-center shadow-xl backdrop-blur-md"
          >
            <div className="font-brand text-base font-bold text-ink">
              No GIS-Valid Parcels Match Active Filters
            </div>
            <p className="mt-1 max-w-xs text-xs text-ink-muted">
              Reset ward, property category, search, or audit status filters to display spatial markers.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSearch('')
                setWard('all')
                setPropertyType('all')
                setAuditStatus('all')
              }}
              className="mt-3 h-8 bg-brand-accent text-xs font-semibold text-brand-accent-fg hover:opacity-90"
            >
              Clear Map Filters
            </Button>
          </div>
        )}
        <div className="pointer-events-auto absolute bottom-4 left-4 z-10 rounded-2xl border border-edge bg-surface/95 p-3 shadow-lg backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between gap-4 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
            <span>
              Legend ({data?.total_valid_markers ?? 0} plotted
              {data && data.excluded_invalid_gis_count > 0
                ? ` · ${data.excluded_invalid_gis_count} invalid excluded`
                : ''}
              )
            </span>
            <span className="text-ink-muted">EPSG:4326</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-medium text-ink">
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
          {showHeatmap && (
            <div className="mt-2 flex items-center gap-2 border-t border-edge pt-1.5 text-[10px] text-ink-muted">
              <span>Discrepancy Halo Intensity (Non-Boundary)</span>
              <span className="h-2 flex-1 rounded-full bg-gradient-to-r from-[var(--ca-brand-highlight)] via-[var(--ca-brand-accent)] to-[#E11D48]" />
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* BOTTOM-CENTER FLOATING PILL TOOL DOCK (CHARCOAL CONTROL RAIL)     */}
        {/* ================================================================= */}
        <div className="pointer-events-auto absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#18181B]/95 p-1.5 text-[#FAFAF9] shadow-xl backdrop-blur-md md:flex">
          <button
            type="button"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
            onClick={() => void toggleFullscreen()}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAFAF9] hover:bg-white/15"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            title="Fit All Parcels"
            aria-label="Reset map bounds to fit all parcels"
            onClick={() => {
              setWard('all')
              setResetNonce((n) => n + 1)
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAFAF9] hover:bg-white/15"
          >
            <Compass className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Toggle Marker Clusters"
            aria-label="Toggle Marker Clusters"
            onClick={() => setEnableClustering((v) => !v)}
            className={`flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold ${
              enableClustering
                ? 'bg-brand-accent text-brand-accent-fg'
                : 'text-[#D6D3D1] hover:bg-white/15'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Clusters</span>
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/20" />
          <button
            type="button"
            title="Zoom In"
            aria-label="Zoom In"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAFAF9] hover:bg-white/15"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Zoom Out"
            aria-label="Zoom Out"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#FAFAF9] hover:bg-white/15"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Bottom Sheet Inspector (< xl) */}
      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[82dvh] overflow-y-auto rounded-t-3xl border-edge bg-surface xl:hidden"
        >
          <SheetHeader className="border-b border-edge pb-3 text-left">
            <SheetTitle className="font-brand text-lg font-bold text-ink">
              {selectedMarker?.property_id ?? 'Parcel Details'} · Ward {selectedMarker?.ward_no ?? '—'}
            </SheetTitle>
            <SheetDescription className="text-xs text-ink-muted">
              Spatial parcel calculation &amp; audit inspection details
            </SheetDescription>
          </SheetHeader>
          {selectedMarker && <div className="p-4">{renderInspectorBody(selectedMarker)}</div>}
        </SheetContent>
      </Sheet>
    </AppShell>
  )
}
