'use client'

import { Flame, MapPin, Route, Car } from 'lucide-react'

import { SHIFTS, WEEKDAYS } from '@/lib/tactical-data'
import type { BoStatusFilter, IncidentSeverity, LayerState, PriorityState, Shift, Weekday } from '@/lib/types'

interface MapToolbarProps {
  day: Weekday
  shift: Shift
  layers: LayerState
  priorities: PriorityState
  boStatusFilter: BoStatusFilter
  onDayChange: (d: Weekday) => void
  onShiftChange: (s: Shift) => void
  onToggleLayer: (key: keyof LayerState) => void
  onTogglePriority: (key: IncidentSeverity) => void
  onBoStatusFilterChange: (status: BoStatusFilter) => void
}

const LAYER_META: { key: keyof LayerState; label: string; icon: typeof Flame; color: string }[] = [
  { key: 'heat', label: 'Manchas', icon: Flame, color: 'text-incident-high' },
  { key: 'incidents', label: 'Ocorrências', icon: MapPin, color: 'text-incident-medium' },
  { key: 'units', label: 'Viaturas', icon: Car, color: 'text-patrol' },
  { key: 'routes', label: 'Rotas', icon: Route, color: 'text-available' },
]

export function MapToolbar({
  day,
  shift,
  layers,
  priorities,
  boStatusFilter,
  onDayChange,
  onShiftChange,
  onToggleLayer,
  onTogglePriority,
  onBoStatusFilterChange,
}: MapToolbarProps) {
  return (
    <div className="pointer-events-auto flex max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-lg border border-border bg-panel p-2 shadow-2xl glass">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Dia
        </span>
        <div className="flex gap-0.5">
          {WEEKDAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDayChange(d)}
              className={`h-7 w-9 rounded text-[11px] font-medium transition-colors ${
                day === d
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <span className="ml-1 hidden h-5 w-px bg-border sm:block" />

        <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Turno
        </span>
        <div className="flex gap-0.5">
          {SHIFTS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onShiftChange(s)}
              className={`h-7 rounded px-2.5 text-[11px] font-medium transition-colors ${
                shift === s
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">B.O.s</span>
        {([
          ['todos', 'Todos'],
          ['aberto', 'Abertos'],
          ['fechado', 'Fechados'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => onBoStatusFilterChange(value)}
            className={boStatusFilter === value
              ? 'rounded-md border border-primary/50 bg-primary/15 px-2 py-1.5 text-[11px] text-primary'
              : 'rounded-md border border-transparent px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground'}
          >
            {label}
          </button>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Prioridade</span>
        <button type="button" onClick={() => onTogglePriority('alta')} className={priorities.alta ? 'rounded-md border border-border bg-secondary px-2 py-1.5 text-[11px] text-foreground' : 'rounded-md px-2 py-1.5 text-[11px] text-muted-foreground'}><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-incident-high" />Alta</button>
        <button type="button" onClick={() => onTogglePriority('media')} className={priorities.media ? 'rounded-md border border-border bg-secondary px-2 py-1.5 text-[11px] text-foreground' : 'rounded-md px-2 py-1.5 text-[11px] text-muted-foreground'}><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-incident-medium" />Média</button>
        <button type="button" onClick={() => onTogglePriority('baixa')} className={priorities.baixa ? 'rounded-md border border-border bg-secondary px-2 py-1.5 text-[11px] text-foreground' : 'rounded-md px-2 py-1.5 text-[11px] text-muted-foreground'}><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-incident-low" />Baixa</button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        {LAYER_META.map(({ key, label, icon: Icon, color }) => {
          const on = layers[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleLayer(key)}
              aria-pressed={on}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                on
                  ? 'border-border bg-secondary text-foreground'
                  : 'border-transparent bg-transparent text-muted-foreground/60 hover:text-muted-foreground'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${on ? color : ''}`} />
              {label}
              <span
                className={`ml-0.5 h-1.5 w-1.5 rounded-full ${on ? 'bg-available' : 'bg-muted-foreground/40'}`}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
