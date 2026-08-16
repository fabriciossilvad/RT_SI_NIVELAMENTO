import type { Incident, LatLng, Unit, UnitStatus } from '@/lib/types'
import {
  CommandCenterRepository,
  type CommandCenterSnapshot,
  type DispatchResult,
} from './command-center-repository'

/**
 * Ready-to-use REST adapter. Point it at the future backend and swap it in
 * `dependencies.ts`; no dashboard component needs to change.
 */
export class HttpCommandCenterRepository extends CommandCenterRepository {
  readonly positionAuthority = 'backend' as const

  constructor(private readonly baseUrl: string) {
    super()
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
    if (!response.ok) throw new Error(`Backend respondeu ${response.status}`)
    return response.json() as Promise<T>
  }

  getSnapshot() {
    return this.request<CommandCenterSnapshot>('/command-center')
  }

  createIncident(incident: Incident) {
    return this.request<Incident>('/incidents', {
      method: 'POST',
      body: JSON.stringify(incident),
    })
  }

  updateUnitStatus(unitId: string, status: UnitStatus) {
    return this.request<Unit>(`/units/${encodeURIComponent(unitId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  }

  updateUnitPosition(unitId: string, position: LatLng) {
    return this.request<Unit>(`/units/${encodeURIComponent(unitId)}/position`, {
      method: 'PATCH',
      body: JSON.stringify({ position }),
    })
  }

  startPatrol(unitId: string, route: LatLng[]) {
    return this.request<Unit>(`/units/${encodeURIComponent(unitId)}/patrol`, {
      method: 'PATCH',
      body: JSON.stringify({ route }),
    })
  }

  dispatchIncident(incidentId: string) {
    return this.request<DispatchResult>(`/incidents/${encodeURIComponent(incidentId)}/dispatch`, {
      method: 'POST',
    })
  }
}
