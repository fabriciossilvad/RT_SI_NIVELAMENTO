import { NextRequest, NextResponse } from 'next/server'

import type { LatLng } from '@/lib/types'

export async function GET(request: NextRequest) {
  const requestedPoints = request.nextUrl.searchParams
    .get('points')
    ?.split('|')
    .map((point) => point.split(',').map(Number))
  const start = request.nextUrl.searchParams.get('start')?.split(',').map(Number)
  const end = request.nextUrl.searchParams.get('end')?.split(',').map(Number)
  const points = requestedPoints?.length ? requestedPoints : start && end ? [start, end] : null

  if (!points || points.length < 2 || points.some((point) => point.length !== 2 || point.some(Number.isNaN))) {
    return NextResponse.json({ error: 'Coordenadas inválidas' }, { status: 400 })
  }

  const coordinates = points.map(([lat, lng]) => `${lng},${lat}`).join(';')
  const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`

  try {
    const response = await fetch(url, { next: { revalidate: 60 } })
    if (!response.ok) throw new Error(`OSRM respondeu ${response.status}`)

    const data = await response.json()
    const route = data.routes?.[0]
    if (!route?.geometry?.coordinates) throw new Error('Rota não encontrada')

    const path: LatLng[] = route.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng],
    )

    return NextResponse.json({
      path,
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      etaMin: Math.max(1, Math.round(route.duration / 60)),
    })
  } catch {
    return NextResponse.json({ error: 'Não foi possível calcular a rota viária' }, { status: 502 })
  }
}
