import { HEAT_POINTS, INCIDENTS, UNITS } from '@/lib/tactical-data'
import type { Incident, LatLng, UnitStatus } from '@/lib/types'
import {
  CommandCenterRepository,
  type CommandCenterSnapshot,
} from './command-center-repository'

const clone = <T,>(value: T): T => structuredClone(value)

/** In-memory adapter. It behaves asynchronously like a real backend. */
export class MockCommandCenterRepository extends CommandCenterRepository {
  readonly positionAuthority = 'simulation' as const
  private incidents = clone(INCIDENTS)
  private units = clone(UNITS)
  private heatPoints = clone(HEAT_POINTS)

  async getSnapshot(): Promise<CommandCenterSnapshot> {
    return clone({ incidents: this.incidents, units: this.units, heatPoints: this.heatPoints })
  }

  async createIncident(incident: Incident): Promise<Incident> {
    if (this.incidents.some((item) => item.id === incident.id)) {
      throw new Error(`A ocorrência ${incident.id} já existe`)
    }
    this.incidents.unshift(clone(incident))
    return clone(incident)
  }

  async updateUnitStatus(unitId: string, status: UnitStatus) {
    const unit = this.units.find((item) => item.id === unitId)
    if (!unit) throw new Error(`Viatura ${unitId} não encontrada`)
    unit.status = status
    if (status === 'disponivel') unit.route = []
    return clone(unit)
  }

  async updateUnitPosition(unitId: string, position: LatLng) {
    const unit = this.units.find((item) => item.id === unitId)
    if (!unit) throw new Error(`Viatura ${unitId} não encontrada`)
    unit.position = clone(position)
    return clone(unit)
  }

  async startPatrol(unitId: string, route: LatLng[]) {
    const unit = this.units.find((item) => item.id === unitId)
    if (!unit) throw new Error(`Viatura ${unitId} não encontrada`)
    unit.status = 'patrulhamento'
    unit.route = clone(route)
    return clone(unit)
  }

  async dispatchIncident(incidentId: string) {
    const incident = this.incidents.find((item) => item.id === incidentId)
    if (!incident) throw new Error(`Ocorrência ${incidentId} não encontrada`)
    const quantity = incident.severity === 'alta' ? 2 : 1
    const selected = this.units.filter((unit) => unit.status !== 'deslocamento').slice(0, quantity)
    if (selected.length < quantity) throw new Error('Não há viaturas suficientes')
    selected.forEach((unit) => { unit.status = 'deslocamento' })
    return clone({ incidentId, units: selected })
  }
}
