import { Vector3 } from 'three'

export const SPAWN_SPREAD_UNITS = 1.6

export function spawnDirectionAt(centre: Vector3, planetRadius: number, bearing: number, distance: number) {
  const helper = Math.abs(centre.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = new Vector3().crossVectors(helper, centre).normalize()
  const north = new Vector3().crossVectors(centre, east)
  const offset = east
    .multiplyScalar(Math.cos(bearing))
    .addScaledVector(north, Math.sin(bearing))
    .multiplyScalar(distance / planetRadius)
  return centre.clone().add(offset).normalize()
}

export function spreadSpawnDirection(centre: Vector3, planetRadius: number) {
  return spawnDirectionAt(centre, planetRadius, Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * SPAWN_SPREAD_UNITS)
}
