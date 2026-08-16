'use client'

import { ChevronLeft, Crosshair, ListFilter, Siren } from 'lucide-react'

import { SEVERITY } from '@/lib/status'
import type { Incident } from '@/lib/types'

interface IncidentsOverlayProps {
  incidents: Incident[]
  selectedIncidentId: string | null
  collapsed: boolean
  onToggle: () => void
  onSelect: (id: string) => void
  onFocus: (incident: Incident) => void
}

export function IncidentsOverlay({
  incidents,
  selectedIncidentId,
  collapsed,
  onToggle,
  onSelect,
  onFocus,
}: IncidentsOverlayProps) {
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="pointer-events-auto flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-2.5 text-xs font-medium text-foreground shadow-xl glass hover:bg-secondary"
      >
        <Siren className="h-4 w-4 text-incident-high" />
        Ocorrências
        <span className="rounded-full bg-incident-high/20 px-1.5 text-[10px] font-semibold text-incident-high">
          {incidents.length}
        </span>
      </button>
    )
  }

  return (
    <div className="pointer-events-auto flex h-full w-[300px] max-w-[calc(100vw-2rem)] flex-col rounded-lg border border-border bg-panel shadow-2xl glass">
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Siren className="h-4 w-4 text-incident-high" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Ocorrências em Tempo Real
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Recolher painel"
          className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between px-3 py-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <ListFilter className="h-3.5 w-3.5" />
          Feed ativo
        </span>
        <span className="font-mono">{incidents.length} registros</span>
      </div>

      <div className="slim-scroll flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {incidents.map((incident) => {
          const sev = SEVERITY[incident.severity]
          const active = incident.id === selectedIncidentId
          return (
            <article
              key={incident.id}
              onClick={() => onSelect(incident.id)}
              className={`cursor-pointer rounded-md border bg-secondary/30 p-2.5 transition-all hover:bg-secondary/60 ${
                active ? 'border-primary/60 ring-1 ring-primary/40' : 'border-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">{incident.id}</span>
                <div className="flex items-center gap-1.5">
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                    (incident.status ?? 'aberto') === 'aberto'
                      ? 'bg-incident-medium/15 text-incident-medium'
                      : 'bg-available/15 text-available'
                  }`}>
                    {incident.status ?? 'aberto'}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">{incident.timestamp}</span>
                </div>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ background: sev.token }}
                />
                <h3 className="truncate text-sm font-medium text-foreground">{incident.type}</h3>
              </div>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">{incident.address}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className={`text-[10px] font-semibold uppercase ${sev.text}`}>
                  Severidade {sev.label}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onFocus(incident)
                  }}
                  className="flex items-center gap-1 rounded bg-secondary px-2 py-1 text-[10px] font-medium text-foreground hover:bg-primary hover:text-primary-foreground"
                >
                  <Crosshair className="h-3 w-3" />
                  Ver no Mapa
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
