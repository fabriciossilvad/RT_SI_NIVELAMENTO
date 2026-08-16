import type { HeatPoint, Incident, LatLng, Unit, UnitStatus } from '@/lib/types'

export interface CommandCenterSnapshot {
  incidents: Incident[]
  units: Unit[]
  heatPoints: HeatPoint[]
}

export interface DispatchResult {
  incidentId: string
  units: Unit[]
}

/**
 * Persistence boundary for the command center. UI and application services
 * depend on this contract, never on the mock arrays or an HTTP client.
 */
export abstract class CommandCenterRepository {
  /** Defines whether unit coordinates are produced locally or are authoritative in the API. */
  abstract readonly positionAuthority: 'simulation' | 'backend'
  abstract getSnapshot(): Promise<CommandCenterSnapshot>
  abstract createIncident(incident: Incident): Promise<Incident>
  abstract updateUnitStatus(unitId: string, status: UnitStatus): Promise<Unit>
  abstract updateUnitPosition(unitId: string, position: LatLng): Promise<Unit>
  abstract startPatrol(unitId: string, route: LatLng[]): Promise<Unit>
  abstract dispatchIncident(incidentId: string): Promise<DispatchResult>
}
