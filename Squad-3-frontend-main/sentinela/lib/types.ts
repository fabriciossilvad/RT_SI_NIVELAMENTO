export type LatLng = [number, number]

export type Weekday = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex' | 'Sáb' | 'Dom'
export type Shift = 'Manhã' | 'Tarde' | 'Noite' | 'Madrugada'

export type UnitStatus = 'patrulhamento' | 'deslocamento' | 'disponivel'

export interface Unit {
  id: string
  crew: string
  status: UnitStatus
  position: LatLng
  battery: number
  signal: number
  location: string
  route: LatLng[]
}

export type IncidentSeverity = 'alta' | 'media' | 'baixa'
export type BoStatus = 'aberto' | 'fechado'
export type BoStatusFilter = 'todos' | BoStatus
export type PriorityState = Record<IncidentSeverity, boolean>

export interface Incident {
  id: string
  type: string
  severity: IncidentSeverity
  position: LatLng
  address: string
  description: string
  timestamp: string
  status?: BoStatus
}

export interface HeatPoint {
  position: LatLng
  intensity: number
  days: Weekday[]
  shifts: Shift[]
  status?: BoStatus
  totalOccurrences?: number
}

export interface Waypoint {
  order: number
  label: string
  note: string
  position: LatLng
}

export interface OptimizedRoute {
  unitId: string
  incidentId?: string
  distanceKm: number
  etaMin: number
  waypoints: Waypoint[]
  path: LatLng[]
}

export interface LayerState {
  heat: boolean
  incidents: boolean
  units: boolean
  routes: boolean
}
