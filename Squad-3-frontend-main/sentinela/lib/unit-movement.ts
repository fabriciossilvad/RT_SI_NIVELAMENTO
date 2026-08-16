import type { LatLng } from '@/lib/types'

export interface MovementCursor {
  routeKey: string
  nextPointIndex: number
  arrived?: boolean
}

const EARTH_RADIUS_KM = 6371

export function distanceBetween(a: LatLng, b: LatLng): number {
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const lat1 = (a[0] * Math.PI) / 180
  const lat2 = (b[0] * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

/** Advances a marker by a fixed distance, consuming as many short segments as needed. */
export function advanceAlongRoute(
  position: LatLng,
  path: LatLng[],
  distanceKm: number,
  cursor: MovementCursor,
  loop: boolean,
): { position: LatLng; cursor: MovementCursor; arrived: boolean } {
  if (path.length < 2 || distanceKm <= 0) return { position, cursor, arrived: false }

  let current: LatLng = position
  let remainingKm = distanceKm
  // Zero é válido depois de completar uma volta: representa o retorno ao início.
  let nextPointIndex = Math.min(Math.max(cursor.nextPointIndex, 0), path.length - 1)

  while (remainingKm > 0) {
    const target = path[nextPointIndex]
    const segmentKm = distanceBetween(current, target)

    if (segmentKm > remainingKm) {
      const ratio = remainingKm / segmentKm
      current = [
        current[0] + (target[0] - current[0]) * ratio,
        current[1] + (target[1] - current[1]) * ratio,
      ]
      remainingKm = 0
      break
    }

    current = target
    remainingKm -= segmentKm

    if (nextPointIndex < path.length - 1) {
      nextPointIndex += 1
      continue
    }

    if (!loop) {
      return {
        position: path[path.length - 1],
        cursor: { ...cursor, nextPointIndex },
        arrived: true,
      }
    }

    nextPointIndex = 0
  }

  return {
    position: current,
    cursor: { ...cursor, nextPointIndex },
    arrived: false,
  }
}
