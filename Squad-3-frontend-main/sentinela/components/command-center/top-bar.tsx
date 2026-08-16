'use client'

import { Plus, Radio, ShieldAlert } from 'lucide-react'

interface TopBarProps {
  activeUnits: number
  totalUnits: number
  incidentsToday: number
  onNewBO: () => void
}

function StatusChip({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'live' | 'patrol' | 'dispatch'
}) {
  const dot =
    tone === 'live' ? 'bg-available' : tone === 'patrol' ? 'bg-patrol' : 'bg-dispatch'
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-secondary/40 px-3 py-1.5">
      <span className={`relative flex h-2 w-2 ${tone === 'live' ? '' : ''}`}>
        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${dot} opacity-60`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono text-xs font-semibold text-foreground">{value}</span>
    </div>
  )
}

export function TopBar({ activeUnits, totalUnits, incidentsToday, onNewBO }: TopBarProps) {
  return (
    <header className="z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-panel px-4 py-2.5 glass">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/15 ring-1 ring-primary/30">
          <ShieldAlert className="h-5 w-5 text-primary" />
        </div>
        <div className="leading-tight">
          <h1 className="text-sm font-semibold tracking-tight text-foreground">
            Sentinela
          </h1>
          <p className="text-[11px] text-muted-foreground">Centro de Comando Tático & Despacho</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusChip label="Tempo Real" value="ONLINE" tone="live" />
        <StatusChip label="Viaturas Ativas" value={`${activeUnits}/${totalUnits}`} tone="patrol" />
        <StatusChip label="B.O.s Hoje" value={String(incidentsToday)} tone="dispatch" />
      </div>

      <button
        type="button"
        onClick={onNewBO}
        className="flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02] active:scale-95"
      >
        <Plus className="h-4 w-4" />
        Novo B.O.
        <Radio className="ml-0.5 h-3.5 w-3.5 opacity-70" />
      </button>
    </header>
  )
}
