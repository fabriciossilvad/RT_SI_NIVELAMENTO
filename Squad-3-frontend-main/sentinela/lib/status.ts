import type { IncidentSeverity, UnitStatus } from './types'

export const UNIT_STATUS: Record<
  UnitStatus,
  { label: string; token: string; dot: string; text: string; pulse: string }
> = {
  patrulhamento: {
    label: 'Em Patrulhamento',
    token: 'var(--patrol)',
    dot: 'bg-patrol',
    text: 'text-patrol',
    pulse: 'oklch(0.68 0.17 245 / 55%)',
  },
  deslocamento: {
    label: 'Em Deslocamento',
    token: 'var(--dispatch)',
    dot: 'bg-dispatch',
    text: 'text-dispatch',
    pulse: 'oklch(0.79 0.16 72 / 55%)',
  },
  disponivel: {
    label: 'Disponível',
    token: 'var(--available)',
    dot: 'bg-available',
    text: 'text-available',
    pulse: 'oklch(0.76 0.18 155 / 0%)',
  },
}

export const SEVERITY: Record<
  IncidentSeverity,
  { label: string; token: string; text: string; ring: string }
> = {
  alta: {
    label: 'Alta',
    token: 'var(--incident-high)',
    text: 'text-incident-high',
    ring: 'ring-incident-high/40',
  },

  media: {
    label: 'Média',
    token: 'var(--incident-medium)',
    text: 'text-incident-medium',
    ring: 'ring-incident-medium/40',
  },
  baixa: {
    label: 'Baixa',
    token: 'var(--incident-low)',
    text: 'text-incident-low',
    ring: 'ring-incident-low/40',
  },
}
