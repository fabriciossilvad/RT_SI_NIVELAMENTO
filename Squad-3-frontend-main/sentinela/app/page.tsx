'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'

import { FleetOverlay } from '@/components/command-center/fleet-overlay'
import { IncidentsOverlay } from '@/components/command-center/incidents-overlay'
import { MapToolbar } from '@/components/command-center/map-toolbar'
import { NewBOModal } from '@/components/command-center/new-bo-modal'
import { TopBar } from '@/components/command-center/top-bar'
import { commandCenterRepository, routingService } from '@/lib/dependencies'
import { advanceAlongRoute, type MovementCursor } from '@/lib/unit-movement'
import {
  filterHeat,
  optimizeRoute,
  routeToIncident,
} from '@/lib/tactical-data'
import type {
  Incident,
  BoStatusFilter,
  HeatPoint,
  LatLng,
  LayerState,
  OptimizedRoute,
  PriorityState,
  Shift,
  Unit,
  Weekday,
} from '@/lib/types'

const TacticalMap = dynamic(() => import('@/components/command-center/tactical-map'), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-background tactical-grid">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="font-mono text-xs uppercase tracking-widest">Carregando mapa tático…</p>
      </div>
    </div>
  ),
})

const MOVEMENT_INTERVAL_MS = 1000
const BACKEND_POSITION_INTERVAL_MS = 3000
const PATROL_STEP_KM = 0.04
const DISPATCH_STEP_KM = 0.075

export default function CommandCenter() {
  const [day, setDay] = useState<Weekday>('Sex')
  const [shift, setShift] = useState<Shift>('Noite')
  const [layers, setLayers] = useState<LayerState>({
    heat: true,
    incidents: true,
    units: true,
    routes: true,
  })
  const [priorities, setPriorities] = useState<PriorityState>({ alta: true, media: true, baixa: true })
  const [boStatusFilter, setBoStatusFilter] = useState<BoStatusFilter>('todos')

  const [incidents, setIncidents] = useState<Incident[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [allHeatPoints, setAllHeatPoints] = useState<HeatPoint[]>([])

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null)
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null)
  const [optimizedRoute, setOptimizedRoute] = useState<OptimizedRoute | null>(null)
  const [allocatedRoutes, setAllocatedRoutes] = useState<OptimizedRoute[]>([])
  const [dispatched, setDispatched] = useState(false)

  const [focus, setFocus] = useState<{ position: LatLng; zoom?: number; ts: number } | null>(null)
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const movementCursors = useRef<Record<string, MovementCursor>>({})
  const unitsRef = useRef<Unit[]>([])

  const heatPoints = useMemo(
    () => filterHeat(allHeatPoints, day, shift, boStatusFilter),
    [allHeatPoints, day, shift, boStatusFilter],
  )
  const activeUnits = units.length
  const visibleIncidents = useMemo(
    () => incidents.filter(
      (incident) =>
        priorities[incident.severity] &&
        (boStatusFilter === 'todos' || (incident.status ?? 'aberto') === boStatusFilter),
    ),
    [incidents, priorities, boStatusFilter],
  )

  useEffect(() => {
    unitsRef.current = units
  }, [units])

  useEffect(() => {
    let active = true
    commandCenterRepository
      .getSnapshot()
      .then(async (snapshot) => {
        if (!active) return
        setIncidents(snapshot.incidents)
        setAllHeatPoints(snapshot.heatPoints)

        const unitsWithStreetRoutes = await Promise.all(
          snapshot.units.map(async (unit) => {
            if (unit.status !== 'patrulhamento' || unit.route.length < 2) return unit
            try {
              const closedPatrol = [...unit.route, unit.route[0]]
              const streetRoute = await routingService.calculate(closedPatrol)
              return {
                ...unit,
                position: streetRoute.path[0] ?? unit.position,
                route: streetRoute.path,
              }
            } catch {
              // Sem uma rota viária válida, a unidade permanece parada em vez
              // de atravessar quadras em linha reta.
              return { ...unit, route: [] }
            }
          }),
        )
        if (active) setUnits(unitsWithStreetRoutes)
      })
      .catch(() => active && setToast('Não foi possível carregar os dados operacionais'))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    commandCenterRepository
      .getSnapshot()
      .then((snapshot) => {
        if (!active) return
        setIncidents(snapshot.incidents)
        setAllHeatPoints(snapshot.heatPoints)
      })
      .catch(() => active && setToast('Não foi possível atualizar o filtro de B.O.s'))
    return () => {
      active = false
    }
  }, [boStatusFilter])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setUnits((currentUnits) =>
        currentUnits.map((unit) => {
          const allocation = allocatedRoutes.find((route) => route.unitId === unit.id)
          const path = allocation?.path ?? unit.route
          const isDispatch = Boolean(allocation)

          if ((!isDispatch && unit.status !== 'patrulhamento') || path.length < 2) return unit

          const routeKey = allocation
            ? `bo:${allocation.incidentId}:${path.length}`
            : `patrol:${path.map((point) => point.join(',')).join(';')}`
          const previousCursor = movementCursors.current[unit.id]
          if (previousCursor?.routeKey === routeKey && previousCursor.arrived) return unit
          const cursor =
            previousCursor?.routeKey === routeKey
              ? previousCursor
              : { routeKey, nextPointIndex: 1 }
          const movement = advanceAlongRoute(
            unit.position,
            path,
            isDispatch ? DISPATCH_STEP_KM : PATROL_STEP_KM,
            cursor,
            !isDispatch,
          )

          movementCursors.current[unit.id] = movement.cursor
          if (movement.arrived && allocation?.incidentId) {
            movementCursors.current[unit.id] = { ...movement.cursor, arrived: true }
            return {
              ...unit,
              position: movement.position,
              location: `No local de ${allocation.incidentId}`,
            }
          }

          return { ...unit, position: movement.position }
        }),
      )
    }, MOVEMENT_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [allocatedRoutes])

  useEffect(() => {
    if (commandCenterRepository.positionAuthority !== 'backend') return

    let requestInProgress = false
    const synchronizePositions = async () => {
      if (requestInProgress) return
      requestInProgress = true
      try {
        const movingUnits = unitsRef.current.filter(
          (unit) => unit.status === 'patrulhamento' || unit.status === 'deslocamento',
        )
        await Promise.allSettled(
          movingUnits.map((unit) =>
            commandCenterRepository.updateUnitPosition(unit.id, unit.position),
          ),
        )
      } catch {
        // A próxima sincronização envia a posição local mais recente.
      } finally {
        requestInProgress = false
      }
    }

    const timer = window.setInterval(synchronizePositions, BACKEND_POSITION_INTERVAL_MS)
    return () => {
      window.clearInterval(timer)
    }
  }, [])

  function flash(message: string) {
    setToast(message)
    window.clearTimeout((flash as unknown as { t?: number }).t)
    ;(flash as unknown as { t?: number }).t = window.setTimeout(() => setToast(null), 3200)
  }

  function toggleLayer(key: keyof LayerState) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function togglePriority(key: keyof PriorityState) {
    setPriorities((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function handleSelectUnit(id: string) {
    setSelectedUnitId(id)
    const allocation = allocatedRoutes.find((route) => route.unitId === id)
    if (allocation) {
      setOptimizedRoute(allocation)
      setSelectedIncidentId(allocation.incidentId ?? null)
    }
    const unit = units.find((u) => u.id === id)
    if (unit) setFocus({ position: unit.position, zoom: 15, ts: Date.now() })
  }

  function handleSelectIncident(id: string) {
    setSelectedIncidentId(id)
    const incident = incidents.find((i) => i.id === id)
    if (incident) setFocus({ position: incident.position, zoom: 16, ts: Date.now() })
  }

  async function handleCalculateRoute() {
    const unit = units.find((u) => u.id === selectedUnitId)
    if (!unit) return
    if (!heatPoints.length) {
      flash('Não há manchas de calor para os filtros selecionados')
      return
    }
    const route = optimizeRoute(unit, heatPoints)
    setOptimizedRoute(null)
    setDispatched(false)
    setFocus({ position: unit.position, zoom: 13, ts: Date.now() })
    flash(`Calculando rota viária otimizada para ${unit.id}…`)

    try {
      const streetRoute = await routingService.calculate(route.path)
      const routed = { ...route, ...streetRoute }
      setOptimizedRoute(routed)
      flash(`Rota viária otimizada para ${unit.id} · ${routed.distanceKm} km`)
    } catch {
      setOptimizedRoute(null)
      flash('Roteamento viário indisponível — patrulhamento não foi criado')
    }
  }

  async function handleDispatch() {
    if (!optimizedRoute) return
    try {
      const updated = await commandCenterRepository.startPatrol(
        optimizedRoute.unitId,
        optimizedRoute.path,
      )
      movementCursors.current[optimizedRoute.unitId] = {
        routeKey: '',
        nextPointIndex: 1,
      }
      setUnits((current) => current.map((unit) => unit.id === updated.id ? updated : unit))
      setAllocatedRoutes((current) =>
        current.filter((route) => route.unitId !== optimizedRoute.unitId),
      )
    } catch {
      flash('Não foi possível iniciar o patrulhamento no backend')
      return
    }
    setDispatched(true)
    flash(`Patrulhamento preventivo iniciado para ${optimizedRoute.unitId}`)
  }

  async function handleStopPatrol() {
    const unit = units.find((item) => item.id === selectedUnitId)
    if (!unit || unit.status !== 'patrulhamento') return
    try {
      const updated = await commandCenterRepository.updateUnitStatus(unit.id, 'disponivel')
      delete movementCursors.current[unit.id]
      setUnits((current) => current.map((item) => item.id === updated.id ? updated : item))
      setAllocatedRoutes((current) => current.filter((route) => route.unitId !== unit.id))
      if (optimizedRoute?.unitId === unit.id) setOptimizedRoute(null)
      setDispatched(false)
      flash(`Patrulhamento de ${unit.id} encerrado; viatura disponível`)
    } catch {
      flash(`Não foi possível parar o patrulhamento de ${unit.id}`)
    }
  }

  async function handleUnassign() {
    if (!optimizedRoute?.incidentId) return
    const incidentId = optimizedRoute.incidentId
    const incidentRoutes = allocatedRoutes.filter((route) => route.incidentId === incidentId)
    const unitIds = incidentRoutes.length
      ? incidentRoutes.map((route) => route.unitId)
      : [optimizedRoute.unitId]
    try {
      await Promise.all(
        unitIds.map((unitId) => commandCenterRepository.updateUnitStatus(unitId, 'disponivel')),
      )
    } catch {
      flash(`Não foi possível desalocar as viaturas de ${incidentId}`)
      return
    }
    setOptimizedRoute(null)
    setAllocatedRoutes((prev) => prev.filter((route) => route.incidentId !== incidentId))
    setUnits((prev) =>
      prev.map((unit) =>
        unitIds.includes(unit.id) ? { ...unit, status: 'disponivel' as const, route: [] } : unit,
      ),
    )
    setDispatched(false)
    setSelectedIncidentId(null)
    flash(`${unitIds.join(' e ')} desalocada(s) da ocorrência ${incidentId}`)
  }

  async function handleAllocateNearest(incident: Incident) {
    const existingAllocations = allocatedRoutes.filter((route) => route.incidentId === incident.id)
    if (existingAllocations.length) {
      setSelectedUnitId(existingAllocations[0].unitId)
      setSelectedIncidentId(incident.id)
      setOptimizedRoute(existingAllocations[0])
      setRightCollapsed(false)
      flash(`${incident.id} já está atendida por ${existingAllocations.map((route) => route.unitId).join(' e ')}`)
      return
    }

    let dispatchedUnits: Unit[]
    try {
      const dispatch = await commandCenterRepository.dispatchIncident(incident.id)
      dispatchedUnits = dispatch.units
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível despachar viaturas')
      return
    }
    const unitIds = dispatchedUnits.map((unit) => unit.id)
    setSelectedUnitId(dispatchedUnits[0].id)
    setSelectedIncidentId(incident.id)
    setOptimizedRoute(null)
    setUnits((prev) =>
      prev.map((item) => dispatchedUnits.find((unit) => unit.id === item.id) ?? item),
    )
    setDispatched(false)
    setRightCollapsed(false)
    setFocus({ position: incident.position, zoom: 15, ts: Date.now() })
    flash(`Backend despachou ${unitIds.join(' e ')}; calculando rotas…`)

    const allocations = await Promise.all(
      dispatchedUnits.map(async (unit) => {
        try {
          const streetRoute = await routingService.calculate([unit.position, incident.position])
          return routeToIncident(unit, incident, streetRoute)
        } catch {
          return routeToIncident(unit, incident)
        }
      }),
    )
    setOptimizedRoute(allocations[0])
    setAllocatedRoutes((prev) => [
      ...prev.filter((route) => !unitIds.includes(route.unitId)),
      ...allocations,
    ])
    flash(`${unitIds.join(' e ')} despachada(s) pelo backend para ${incident.id}`)
  }

  async function handleSubmitBO(incident: Incident) {
    try {
      const created = await commandCenterRepository.createIncident(incident)
      setIncidents((prev) => [created, ...prev])
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Não foi possível registrar o B.O.')
      return
    }
    setModalOpen(false)
    setSelectedIncidentId(incident.id)
    setLeftCollapsed(false)
    setFocus({ position: incident.position, zoom: 15, ts: Date.now() })
    flash(`${incident.id} registrado — ${incident.type}`)
  }

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-background">
      <TopBar
        activeUnits={activeUnits}
        totalUnits={units.length}
        incidentsToday={36 + incidents.length}
        onNewBO={() => setModalOpen(true)}
      />

      <div className="relative flex-1 overflow-hidden">
        {/* Map fills the area */}
        <div className="absolute inset-0">
          <TacticalMap
            units={units}
            incidents={visibleIncidents}
            heatPoints={heatPoints}
            layers={layers}
            optimizedRoute={optimizedRoute}
            allocatedRoutes={allocatedRoutes}
            selectedUnitId={selectedUnitId}
            selectedIncidentId={selectedIncidentId}
            focus={focus}
            onSelectUnit={handleSelectUnit}
            onSelectIncident={handleSelectIncident}
            onAllocateNearest={handleAllocateNearest}
          />
        </div>

        {/* Floating overlays layer */}
        <div className="pointer-events-none absolute inset-0 z-[1000] flex flex-col">
          {/* Top-center toolbar */}
          <div className="flex justify-center px-3 pt-3">
            <MapToolbar
              day={day}
              shift={shift}
              layers={layers}
              priorities={priorities}
              boStatusFilter={boStatusFilter}
              onDayChange={setDay}
              onShiftChange={setShift}
              onToggleLayer={toggleLayer}
              onTogglePriority={togglePriority}
              onBoStatusFilterChange={setBoStatusFilter}
            />
          </div>

          {/* Side overlays */}
          <div className="flex flex-1 items-stretch justify-between gap-3 overflow-hidden p-3">
            <IncidentsOverlay
              incidents={visibleIncidents}
              selectedIncidentId={selectedIncidentId}
              collapsed={leftCollapsed}
              onToggle={() => setLeftCollapsed((c) => !c)}
              onSelect={handleSelectIncident}
              onFocus={(incident) => handleSelectIncident(incident.id)}
            />

            <div className="flex-1" />

            <FleetOverlay
              units={units}
              selectedUnitId={selectedUnitId}
              optimizedRoute={optimizedRoute}
              collapsed={rightCollapsed}
              dispatched={dispatched}
              onToggle={() => setRightCollapsed((c) => !c)}
              onSelectUnit={handleSelectUnit}
              onCalculateRoute={handleCalculateRoute}
              onDispatch={handleDispatch}
              onStopPatrol={handleStopPatrol}
              onUnassign={handleUnassign}
            />
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className="pointer-events-none absolute bottom-5 left-1/2 z-[1100] -translate-x-1/2">
            <div className="flex items-center gap-2 rounded-lg border border-available/40 bg-panel px-4 py-2.5 text-sm text-foreground shadow-2xl glass">
              <CheckCircle2 className="h-4 w-4 text-available" />
              {toast}
            </div>
          </div>
        )}
      </div>

      <NewBOModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={handleSubmitBO} />
    </main>
  )
}
