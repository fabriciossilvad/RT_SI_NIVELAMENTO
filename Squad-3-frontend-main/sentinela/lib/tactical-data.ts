import type {
  BoStatusFilter,
  HeatPoint,
  Incident,
  LatLng,
  OptimizedRoute,
  Shift,
  Unit,
  Waypoint,
  Weekday,
} from './types'

export const MAP_CENTER: LatLng = [-16.6869, -49.2648] // Goiânia - GO
export const MAP_ZOOM = 13

export const WEEKDAYS: Weekday[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const SHIFTS: Shift[] = ['Manhã', 'Tarde', 'Noite', 'Madrugada']

export const UNITS: Unit[] = [
  {
    id: 'VP-101',
    crew: 'Sgt. Almeida / Cb. Rocha',
    status: 'patrulhamento',
    position: [-16.6795, -49.2555],
    battery: 87,
    signal: 92,
    location: 'Setor Central',
    route: [
      [-16.6795, -49.2555],
      [-16.6835, -49.2521],
      [-16.6881, -49.2549],
      [-16.6907, -49.2608],
    ],
  },
  {
    id: 'VP-102',
    crew: 'Cb. Ferreira / Sd. Lima',
    status: 'deslocamento',
    position: [-16.7011, -49.2712],
    battery: 64,
    signal: 78,
    location: 'Setor Oeste',
    route: [
      [-16.7011, -49.2712],
      [-16.6968, -49.2666],
      [-16.6921, -49.2648],
    ],
  },
  {
    id: 'VP-103',
    crew: 'Sd. Nunes / Sd. Prado',
    status: 'disponivel',
    position: [-16.6702, -49.2489],
    battery: 100,
    signal: 88,
    location: 'Setor Marista',
    route: [],
  },
  {
    id: 'VP-104',
    crew: 'Cb. Teixeira / Sd. Alves',
    status: 'patrulhamento',
    position: [-16.7098, -49.2503],
    battery: 73,
    signal: 81,
    location: 'Setor Sul',
    route: [
      [-16.7098, -49.2503],
      [-16.7052, -49.2461],
      [-16.7009, -49.2498],
      [-16.7041, -49.2555],
    ],
  },
  {
    id: 'VP-105',
    crew: 'Sgt. Barros / Cb. Dias',
    status: 'disponivel',
    position: [-16.6625, -49.2732],
    battery: 95,
    signal: 90,
    location: 'Setor Campinas',
    route: [],
  },
  {
    id: 'VP-106',
    crew: 'Cb. Moraes / Sd. Reis',
    status: 'deslocamento',
    position: [-16.6889, -49.2801],
    battery: 58,
    signal: 69,
    location: 'Setor Coimbra',
    route: [
      [-16.6889, -49.2801],
      [-16.6851, -49.2748],
      [-16.6822, -49.2689],
    ],
  },
  {
    id: 'VP-107',
    crew: 'Sd. Cardoso / Sd. Pinto',
    status: 'patrulhamento',
    position: [-16.6721, -49.2648],
    battery: 82,
    signal: 85,
    location: 'Setor Bueno',
    route: [
      [-16.6721, -49.2648],
      [-16.6759, -49.2695],
      [-16.6803, -49.2662],
    ],
  },
  {
    id: 'VP-108',
    crew: 'Cb. Gomes / Sd. Vieira',
    status: 'disponivel',
    position: [-16.6958, -49.2412],
    battery: 91,
    signal: 76,
    location: 'Setor Jardim Goiás',
    route: [],
  },
]

export const INCIDENTS: Incident[] = [
  {
    id: 'BO-2026-0912',
    type: 'Roubo a Transeunte',
    severity: 'alta',
    position: [-16.6842, -49.2571],
    address: 'Av. Goiás, 1450 - Setor Central',
    description: 'Vítima abordada por dois indivíduos em motocicleta. Subtração de celular.',
    timestamp: '14:32',
  },
  {
    id: 'BO-2026-0913',
    type: 'Furto de Veículo',
    severity: 'media',
    position: [-16.7025, -49.2688],
    address: 'R. 90, 320 - Setor Oeste',
    description: 'Veículo Fiat Argo prata furtado em via pública.',
    timestamp: '14:05',
  },
  {
    id: 'BO-2026-0914',
    type: 'Perturbação do Sossego',
    severity: 'baixa',
    position: [-16.6688, -49.2721],
    address: 'Al. dos Buritis, 88 - Setor Campinas',
    description: 'Som em volume elevado em estabelecimento comercial.',
    timestamp: '13:48',
  },
  {
    id: 'BO-2026-0915',
    type: 'Lesão Corporal',
    severity: 'alta',
    position: [-16.7071, -49.2489],
    address: 'Av. T-63, 900 - Setor Sul',
    description: 'Desentendimento entre clientes resultou em agressão física.',
    timestamp: '13:20',
  },
  {
    id: 'BO-2026-0916',
    type: 'Roubo a Comércio',
    severity: 'alta',
    position: [-16.6763, -49.2658],
    address: 'R. T-30, 1200 - Setor Bueno',
    description: 'Indivíduo armado rendeu funcionários e levou o caixa.',
    timestamp: '12:57',
  },
  {
    id: 'BO-2026-0917',
    type: 'Tráfico de Entorpecentes',
    severity: 'baixa',
    position: [-16.6901, -49.2795],
    address: 'R. C-140, 45 - Setor Coimbra',
    description: 'Denúncia de comercialização de drogas em ponto conhecido.',
    timestamp: '12:31',
  },
]

// Heat points distributed across the city, tagged by day/shift for filtering
const ALL_DAYS: Weekday[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const NIGHT: Shift[] = ['Noite', 'Madrugada']
const DAY: Shift[] = ['Manhã', 'Tarde']

export const HEAT_POINTS: HeatPoint[] = [
  { position: [-16.684, -49.257], intensity: 0.95, days: ALL_DAYS, shifts: NIGHT },
  { position: [-16.6858, -49.2588], intensity: 0.9, days: ['Sex', 'Sáb', 'Dom'], shifts: NIGHT },
  { position: [-16.6812, -49.2549], intensity: 0.75, days: ALL_DAYS, shifts: ['Tarde', 'Noite'] },
  { position: [-16.7025, -49.2688], intensity: 0.8, days: ['Qui', 'Sex', 'Sáb'], shifts: NIGHT },
  { position: [-16.7001, -49.2662], intensity: 0.6, days: ['Seg', 'Ter', 'Qua'], shifts: DAY },
  { position: [-16.6763, -49.2658], intensity: 0.88, days: ['Sex', 'Sáb'], shifts: ['Tarde', 'Noite'] },
  { position: [-16.6738, -49.2669], intensity: 0.7, days: ALL_DAYS, shifts: DAY },
  { position: [-16.7071, -49.2489], intensity: 0.82, days: ['Sáb', 'Dom'], shifts: NIGHT },
  { position: [-16.7052, -49.2521], intensity: 0.55, days: ['Seg', 'Ter'], shifts: DAY },
  { position: [-16.6901, -49.2795], intensity: 0.72, days: ['Qua', 'Qui', 'Sex'], shifts: NIGHT },
  { position: [-16.6869, -49.2762], intensity: 0.5, days: ALL_DAYS, shifts: ['Madrugada'] },
  { position: [-16.6688, -49.2721], intensity: 0.65, days: ['Sex', 'Sáb', 'Dom'], shifts: ['Noite'] },
  { position: [-16.6958, -49.2412], intensity: 0.58, days: ['Seg', 'Qua', 'Sex'], shifts: DAY },
  { position: [-16.6935, -49.2447], intensity: 0.48, days: ALL_DAYS, shifts: ['Tarde'] },
  { position: [-16.6799, -49.2612], intensity: 0.9, days: ALL_DAYS, shifts: ALL_SHIFTSish() },
  { position: [-16.6702, -49.2489], intensity: 0.45, days: ['Ter', 'Qui'], shifts: DAY },
  { position: [-16.6889, -49.2508], intensity: 0.68, days: ['Sex', 'Sáb'], shifts: NIGHT },
  { position: [-16.7009, -49.2498], intensity: 0.62, days: ['Qui', 'Sex', 'Sáb'], shifts: ['Noite'] },
  { position: [-16.6821, -49.2701], intensity: 0.7, days: ALL_DAYS, shifts: ['Noite', 'Madrugada'] },
  { position: [-16.6772, -49.2585], intensity: 0.85, days: ['Sex', 'Sáb', 'Dom'], shifts: NIGHT },
]

function ALL_SHIFTSish(): Shift[] {
  return ['Manhã', 'Tarde', 'Noite', 'Madrugada']
}

export function filterHeat(
  points: HeatPoint[],
  day: Weekday,
  shift: Shift,
  status: BoStatusFilter = 'todos',
): HeatPoint[] {
  const filtered = points.filter(
    (point) =>
      point.days.includes(day) &&
      point.shifts.includes(shift) &&
      (status === 'todos' || (point.status ?? 'aberto') === status),
  )
  const largestGroup = Math.max(
    ...filtered.map((point) => point.totalOccurrences ?? point.intensity),
    1,
  )
  return filtered.map((point) => ({
    ...point,
    intensity: Number(((point.totalOccurrences ?? point.intensity) / largestGroup).toFixed(2)),
  }))
}

// Haversine distance in km
function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const lat1 = (a[0] * Math.PI) / 180
  const lat2 = (b[0] * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)
  return 2 * R * Math.asin(Math.sqrt(h))
}

const HOTSPOT_LABELS: Record<string, string> = {
  '-16.684,-49.257': 'Av. Goiás - Alta Incidência Noturna',
  '-16.7025,-49.2688': 'R. 90 (Setor Oeste) - Furto de Veículos',
  '-16.6763,-49.2658': 'R. T-30 (Setor Bueno) - Roubo a Comércio',
  '-16.7071,-49.2489': 'Av. T-63 (Setor Sul) - Aglomerações',
  '-16.6901,-49.2795': 'R. C-140 (Coimbra) - Ponto de Tráfico',
  '-16.6772,-49.2585': 'Praça Cívica - Fluxo Noturno',
}

// Patrol only the nearest hotspot to avoid inefficient cross-city circuits.
export function optimizeRoute(
  unit: Unit,
  heatPoints: HeatPoint[],
): OptimizedRoute {
  const intensePoints = heatPoints.filter((point) => point.intensity >= 0.6)
  const candidates = intensePoints.length ? intensePoints : heatPoints
  const nearest = candidates
    .slice()
    .sort((a, b) =>
      distanceKm(unit.position, a.position) - distanceKm(unit.position, b.position) ||
      b.intensity - a.intensity,
    )[0]
  const path: LatLng[] = nearest
    ? [unit.position, nearest.position, unit.position]
    : [unit.position]
  let distanceKmTotal = 0
  for (let i = 1; i < path.length; i++) distanceKmTotal += distanceKm(path[i - 1], path[i])
  // add ~35% for street routing realism
  distanceKmTotal *= 1.35

  const key = nearest ? `${nearest.position[0]},${nearest.position[1]}` : ''
  const waypoints: Waypoint[] = nearest ? [{
    order: 1,
    label: HOTSPOT_LABELS[key] ?? 'Mancha crítica mais próxima',
    note: `Intensidade ${Math.round(nearest.intensity * 100)}% · ${nearest.totalOccurrences ?? 1} B.O.s`,
    position: nearest.position,
  }] : []

  const etaMin = Math.round((distanceKmTotal / 22) * 60) // avg 22 km/h patrol pace

  return {
    unitId: unit.id,
    distanceKm: Math.round(distanceKmTotal * 10) / 10,
    etaMin,
    waypoints,
    path,
  }
}

export function nearestAvailableUnit(units: Unit[], to: LatLng): Unit | null {
  const available = units.filter((u) => u.status !== 'deslocamento')
  if (!available.length) return null
  return available
    .slice()
    .sort((a, b) => distanceKm(a.position, to) - distanceKm(b.position, to))[0]
}

export function routeToIncident(
  unit: Unit,
  incident: Incident,
  streetRoute?: { path: LatLng[]; distanceKm: number; etaMin: number },
): OptimizedRoute {
  const directDistance = distanceKm(unit.position, incident.position) * 1.35

  return {
    unitId: unit.id,
    incidentId: incident.id,
    distanceKm: streetRoute?.distanceKm ?? Math.round(directDistance * 10) / 10,
    etaMin: streetRoute?.etaMin ?? Math.max(1, Math.round((directDistance / 28) * 60)),
    waypoints: [
      {
        order: 1,
        label: `${incident.id} · ${incident.type}`,
        note: incident.address,
        position: incident.position,
      },
    ],
    path: streetRoute?.path ?? [unit.position, incident.position],
  }
}
