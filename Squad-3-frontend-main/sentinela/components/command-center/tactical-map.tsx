'use client'

import L from 'leaflet'
import { Fragment, useEffect, useMemo, useRef } from 'react'
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet'

import { MAP_CENTER, MAP_ZOOM } from '@/lib/tactical-data'
import { SEVERITY, UNIT_STATUS } from '@/lib/status'
import type {
  HeatPoint,
  Incident,
  LatLng,
  LayerState,
  OptimizedRoute,
  Unit,
} from '@/lib/types'

interface FocusTarget {
  position: LatLng
  zoom?: number
  ts: number
}

interface TacticalMapProps {
  units: Unit[]
  incidents: Incident[]
  heatPoints: HeatPoint[]
  layers: LayerState
  optimizedRoute: OptimizedRoute | null
  allocatedRoutes: OptimizedRoute[]
  selectedUnitId: string | null
  selectedIncidentId: string | null
  focus: FocusTarget | null
  onSelectUnit: (id: string) => void
  onSelectIncident: (id: string) => void
  onAllocateNearest: (incident: Incident) => void
}

const UNIT_ROUTE_COLORS = {
  patrulhamento: '#38bdf8',
  deslocamento: '#fbbf24',
  disponivel: '#34d399',
} as const

function HeatLayer({ points, visible }: { points: HeatPoint[]; visible: boolean }) {
  const map = useMap()
  const layerRef = useRef<L.HeatLayer | null>(null)
  const pointsRef = useRef(points)
  const visibleRef = useRef(visible)

  pointsRef.current = points
  visibleRef.current = visible

  useEffect(() => {
    let cancelled = false

    ;(window as unknown as { L: typeof L }).L = L
    import('leaflet.heat').then(() => {
      if (cancelled) return
      const data = pointsRef.current.map(
        (p) => [p.position[0], p.position[1], p.intensity] as [number, number, number],
      )
      const layer = L.heatLayer(data, {
        radius: 34,
        blur: 24,
        max: 1,
        minOpacity: 0.35,
        gradient: {
          0.2: '#1e5fbf',
          0.45: '#22c55e',
          0.65: '#f59e0b',
          0.85: '#f97316',
          1.0: '#ef4444',
        },
      })
      layerRef.current = layer
      if (visibleRef.current) layer.addTo(map)
    })

    return () => {
      cancelled = true
      const layer = layerRef.current
      if (layer && map.hasLayer(layer)) map.removeLayer(layer)
      layerRef.current = null
    }
  }, [map])

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.setLatLngs(
      points.map((p) => [p.position[0], p.position[1], p.intensity]),
    )
    if (visible && !map.hasLayer(layer)) layer.addTo(map)
    if (!visible && map.hasLayer(layer)) map.removeLayer(layer)
  }, [map, points, visible])

  return null
}

function FocusController({ focus }: { focus: FocusTarget | null }) {
  const map = useMap()
  useEffect(() => {
    if (!focus) return
    map.flyTo(focus.position, focus.zoom ?? 15, { duration: 0.9 })
  }, [focus, map])
  return null
}

function unitIcon(unit: Unit, selected: boolean) {
  const cfg = UNIT_STATUS[unit.status]
  const num = unit.id.replace('VP-', '')
  const size = selected ? 38 : 30
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="unit-marker" style="width:${size}px;height:${size}px;background:${cfg.token};--pulse-color:${cfg.pulse};font-size:${selected ? 12 : 10}px;font-weight:700;${
      selected ? 'box-shadow:0 0 0 4px oklch(0.96 0.004 250 / 25%);' : ''
    }">${num}</div>`,
  })
}

function incidentIcon(incident: Incident, selected: boolean) {
  const cfg = SEVERITY[incident.severity]
  const size = selected ? 32 : 26
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<div class="incident-marker" style="width:${size}px;height:${size}px;background:${cfg.token};${
      selected ? 'box-shadow:0 0 0 4px oklch(0.96 0.004 250 / 22%);' : ''
    }"><span style="font-weight:800;font-size:14px;color:oklch(0.16 0.012 258)">!</span></div>`,
  })
}

export default function TacticalMap({
  units,
  incidents,
  heatPoints,
  layers,
  optimizedRoute,
  allocatedRoutes,
  selectedUnitId,
  selectedIncidentId,
  focus,
  onSelectUnit,
  onSelectIncident,
  onAllocateNearest,
}: TacticalMapProps) {
  // Leaflet renders paths on canvas (`preferCanvas`), where CSS variables are not
  // reliably resolved as stroke colors. Use an explicit neon value instead.
  const patrolColor = '#39ff88'

  const displayedRoutes = useMemo(
    () => {
      if (!optimizedRoute) return allocatedRoutes
      if (allocatedRoutes.some((route) => route === optimizedRoute)) return allocatedRoutes
      return [...allocatedRoutes, optimizedRoute]
    },
    [allocatedRoutes, optimizedRoute],
  )

  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_ZOOM}
      zoomControl={false}
      className="h-full w-full"
      preferCanvas
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; OpenStreetMap &copy; CARTO'
      />

      <HeatLayer points={heatPoints} visible={layers.heat} />
      <FocusController focus={focus} />

      {/* Patrol routes for units */}
      {layers.routes &&
        units
          .filter((u) => u.route.length > 1)
          .map((u) => (
            <Polyline
              key={`route-${u.id}`}
              positions={u.route}
              pathOptions={{
                color: UNIT_ROUTE_COLORS[u.status],
                weight: u.id === selectedUnitId ? 4 : 2,
                opacity: u.id === selectedUnitId ? 0.95 : 0.4,
                dashArray: u.status === 'deslocamento' ? '6 8' : undefined,
              }}
            />
          ))}

      {/* Optimized dispatch route */}
      {displayedRoutes.map((route) =>
        route.path.length > 1 ? (
        <Fragment key={`${route.unitId}-${route.incidentId ?? 'patrol'}`}>
          <Polyline
            positions={route.path}
            pathOptions={{ color: '#39ff88', weight: 12, opacity: 0.2 }}
          />
          <Polyline
            positions={route.path}
            pathOptions={{ color: patrolColor, weight: 5, opacity: 1 }}
          />
          {route.waypoints.map((w) => (
            <Marker
              key={`wp-${route.unitId}-${w.order}`}
              position={w.position}
              icon={L.divIcon({
                className: '',
                iconSize: [22, 22],
                iconAnchor: [11, 11],
                html: `<div style="display:grid;place-items:center;width:22px;height:22px;border-radius:9999px;background:${patrolColor};color:oklch(0.16 0.012 258);font-weight:800;font-size:11px;border:2px solid oklch(0.96 0.004 250 / 85%)">${w.order}</div>`,
              })}
            />
          ))}
        </Fragment>
        ) : null,
      )}

      {/* Incident markers */}
      {layers.incidents &&
        incidents.map((incident) => (
          <Marker
            key={incident.id}
            position={incident.position}
            icon={incidentIcon(incident, incident.id === selectedIncidentId)}
            eventHandlers={{ click: () => onSelectIncident(incident.id) }}
          >
            <Popup>
              <div className="w-60 p-3 pr-9 font-sans">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground">{incident.id}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                    style={{ background: SEVERITY[incident.severity].token, color: 'oklch(0.16 0.012 258)' }}
                  >
                    {SEVERITY[incident.severity].label}
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-semibold text-foreground">{incident.type}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{incident.address}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground/80">{incident.description}</p>
                <button
                  type="button"
                  onClick={() => onAllocateNearest(incident)}
                  className="mt-3 w-full rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:opacity-90"
                >
                  Solicitar Despacho
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

      {/* Unit markers */}
      {layers.units &&
        units.map((unit) => (
          <Marker
            key={unit.id}
            position={unit.position}
            icon={unitIcon(unit, unit.id === selectedUnitId)}
            zIndexOffset={unit.id === selectedUnitId ? 1000 : 0}
            eventHandlers={{ click: () => onSelectUnit(unit.id) }}
          >
            <Popup>
              <div className="w-52 p-3 pr-9 font-sans">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-foreground">{unit.id}</span>
                  <span className="text-[11px]" style={{ color: UNIT_STATUS[unit.status].token }}>
                    {UNIT_STATUS[unit.status].label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{unit.crew}</p>
                <p className="mt-1 text-xs text-foreground/80">{unit.location}</p>
              </div>
            </Popup>
          </Marker>
        ))}

    </MapContainer>
  )
}
