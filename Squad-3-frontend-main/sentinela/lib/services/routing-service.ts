import type { LatLng } from '@/lib/types'

export interface StreetRoute {
  path: LatLng[]
  distanceKm: number
  etaMin: number
}

export abstract class RoutingService {
  abstract calculate(points: LatLng[]): Promise<StreetRoute>
}

export class ApiRoutingService extends RoutingService {
  constructor(private readonly endpoint = '/api/route') {
    super()
  }

  async calculate(points: LatLng[]): Promise<StreetRoute> {
    if (points.length < 2) throw new Error('A rota precisa de pelo menos dois pontos')
    const params = new URLSearchParams({
      points: points.map(([lat, lng]) => `${lat},${lng}`).join('|'),
    })
    const response = await fetch(`${this.endpoint}?${params}`)
    if (!response.ok) throw new Error('Serviço de rotas indisponível')
    return response.json() as Promise<StreetRoute>
  }
}
