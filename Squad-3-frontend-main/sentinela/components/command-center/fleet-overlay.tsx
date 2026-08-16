'use client'

import {
  BatteryMedium,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
  Route as RouteIcon,
  SignalHigh,
  Truck,
} from 'lucide-react'

import { UNIT_STATUS } from '@/lib/status'
import type { OptimizedRoute, Unit } from '@/lib/types'

interface FleetOverlayProps {
  units: Unit[]
  selectedUnitId: string | null
  optimizedRoute: OptimizedRoute | null
  collapsed: boolean
  dispatched: boolean
  onToggle: () => void
  onSelectUnit: (id: string) => void
  onCalculateRoute: () => void
  onDispatch: () => void
  onStopPatrol: () => void
  onUnassign: () => void
}

export function FleetOverlay({
  units,
  selectedUnitId,
  optimizedRoute,
  collapsed,
  dispatched,
  onToggle,
  onSelectUnit,
  onCalculateRoute,
  onDispatch,
  onStopPatrol,
  onUnassign,
}: FleetOverlayProps) {
  const selectedUnit = units.find((u) => u.id === selectedUnitId) ?? null

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="pointer-events-auto flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-2.5 text-xs font-medium text-foreground shadow-xl glass hover:bg-secondary"
      >
        <Truck className="h-4 w-4 text-patrol" />
        Frota & Despacho
      </button>
    )
  }

  return (
    <div className="pointer-events-auto flex h-full w-[320px] max-w-[calc(100vw-2rem)] flex-col rounded-lg border border-border bg-panel shadow-2xl glass">
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-patrol" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Frota & Despacho
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Recolher painel"
          className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="slim-scroll flex-1 overflow-y-auto">
        {/* Fleet list */}
        <div className="space-y-2 p-3">
          {units.map((unit) => {
            const cfg = UNIT_STATUS[unit.status]
            const active = unit.id === selectedUnitId
            return (
              <article
                key={unit.id}
                onClick={() => onSelectUnit(unit.id)}
                className={`cursor-pointer rounded-md border bg-secondary/30 p-2.5 transition-all hover:bg-secondary/60 ${
                  active ? 'border-primary/60 ring-1 ring-primary/40' : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-foreground">{unit.id}</span>
                  <span
                    className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ background: `${cfg.token}22`, color: cfg.token }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: cfg.token }} />
                    {cfg.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{unit.crew}</p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {unit.location}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-foreground/80">
                    <BatteryMedium className="h-3.5 w-3.5" />
                    {unit.battery}%
                  </span>
                  <span className="flex items-center gap-1 text-foreground/80">
                    <SignalHigh className="h-3.5 w-3.5" />
                    {unit.signal}%
                  </span>
                </div>
              </article>
            )
          })}
        </div>

        {/* Route optimizer */}
        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center gap-2">
            <RouteIcon className="h-4 w-4 text-primary" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Rotas e Despachos
            </h3>
          </div>

          <div className="rounded-md border border-border bg-secondary/30 p-2.5">
            <p className="text-[11px] text-muted-foreground">Viatura selecionada</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
              {selectedUnit ? `${selectedUnit.id} · ${selectedUnit.location}` : 'Selecione uma viatura'}
            </p>

            <button
              type="button"
              disabled={!selectedUnit}
              onClick={onCalculateRoute}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Navigation className="h-3.5 w-3.5" />
              Criar Patrulhamento por Mancha
            </button>

            {selectedUnit?.status === 'patrulhamento' && (
              <button
                type="button"
                onClick={onStopPatrol}
                className="mt-2 flex w-full items-center justify-center rounded-md border border-incident-high/40 bg-incident-high/10 px-3 py-2 text-xs font-semibold text-incident-high transition-colors hover:bg-incident-high hover:text-white"
              >
                Parar Patrulhamento
              </button>
            )}
          </div>

          {optimizedRoute && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-md border border-border bg-secondary/30 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Distância</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-patrol">
                    {optimizedRoute.distanceKm}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">km</span>
                  </p>
                </div>
                <div className="rounded-md border border-border bg-secondary/30 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Tempo Est.</p>
                  <p className="mt-0.5 flex items-baseline font-mono text-lg font-bold text-dispatch">
                    <Clock className="mr-1 h-3.5 w-3.5 self-center" />
                    {optimizedRoute.etaMin}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">min</span>
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sequência de Waypoints
                </p>
                <ol className="space-y-1.5">
                  {optimizedRoute.waypoints.map((w) => (
                    <li
                      key={w.order}
                      className="flex gap-2 rounded-md border border-border bg-secondary/20 p-2"
                    >
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {w.order}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-foreground">{w.label}</p>
                        <p className="truncate text-[10px] text-muted-foreground">{w.note}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <button
                type="button"
                onClick={onDispatch}
                disabled={dispatched}
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-[1.01] active:scale-95 disabled:cursor-default disabled:bg-available disabled:text-background disabled:shadow-none"
              >
                {dispatched ? 'Patrulhamento Iniciado' : 'Iniciar Patrulhamento Preventivo'}
              </button>

              {optimizedRoute.incidentId && (
                <button
                  type="button"
                  onClick={onUnassign}
                  className="flex w-full items-center justify-center rounded-md border border-incident-high/40 bg-incident-high/10 px-3 py-2 text-xs font-semibold text-incident-high transition-colors hover:bg-incident-high hover:text-white"
                >
                  Desalocar Viatura da Ocorrência
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
