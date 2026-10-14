import { Group, Matrix4, MathUtils, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import type { SurfaceMapping } from '../../surfaceMapping'
import { placementMapping } from '../globe'
import { pockets, type PocketId } from '../layout'
import type { SolidFootprint } from '../solidFootprints'
import { habitats, type Habitat } from './habitats'
import { frameObstacle } from './pasture'
import type { CreatureRig } from './quadrupedRig'
import { speciesProfiles, type Species } from './speciesProfiles'
import { createWanderer, type Wanderer } from './wanderer'

export interface Resident {
  species: Species
  pocketId: PocketId
  habitat: Habitat
  wanderer: Wanderer
  rig: CreatureRig
}

export interface CreatureFrame {
  deltaSeconds: number
  elapsedSeconds: number
  characterPosition?: Vector3
}

const MAXIMUM_STEP_SECONDS = 0.1
const HEADING_PROBE_DISTANCE = 0.05
const VIEW_HORIZON_RADIANS = 1.3
const HEADING_SPREAD_RADIANS = 1.7

function groundOrientation(mapping: SurfaceMapping, point: UnitPoint, heading: number) {
  const up = mapping.directionAt(point)
  const ahead = mapping.directionAt([point[0] + Math.cos(heading) * HEADING_PROBE_DISTANCE, point[1] + Math.sin(heading) * HEADING_PROBE_DISTANCE])
  const forward = ahead.addScaledVector(up, -ahead.dot(up)).normalize()
  return new Matrix4().makeBasis(forward, up, forward.clone().cross(up))
}

function placeOnGround(resident: Resident, mapping: SurfaceMapping) {
  const { point, heading } = resident.wanderer.state
  resident.rig.root.quaternion.setFromRotationMatrix(groundOrientation(mapping, point, heading))
  resident.rig.root.position.copy(mapping.directionAt(point)).multiplyScalar(LAND_TOP_RADIUS + resident.habitat.groundLift)
}

function habitatObstacles(habitat: Habitat, solids: SolidFootprint[]) {
  return [...habitat.obstacles, ...solids.map((solid) => frameObstacle(solid.frame))]
}

function residentsOf(habitat: Habitat, habitatIndex: number, solids: SolidFootprint[]) {
  const profile = speciesProfiles[habitat.species]
  const obstacles = habitatObstacles(habitat, solids)
  const wanderers: Wanderer[] = []
  return habitat.starts.map((start, index): Resident => {
    const seed = habitatIndex * 100 + index + 1
    const wanderer = createWanderer({
      pasture: habitat.pasture,
      obstacles,
      neighbours: () => wanderers.filter((other) => other !== wanderer).map((other) => other.state.point),
      separation: profile.separation,
      start,
      heading: seed * HEADING_SPREAD_RADIANS,
      seed,
      temperament: profile.temperament,
    })
    wanderers.push(wanderer)
    return { species: habitat.species, pocketId: habitat.pocketId, habitat, wanderer, rig: profile.createRig(seed) }
  })
}

export function createCreatures(options: { solidsByPocket: Partial<Record<string, SolidFootprint[]>> }) {
  const residents = habitats.flatMap((habitat, index) => residentsOf(habitat, index, options.solidsByPocket[habitat.pocketId] ?? []))
  const mappings = new Map<PocketId, SurfaceMapping>(Object.entries(pockets).map(([id, pocket]) => [id as PocketId, placementMapping(pocket)]))
  const pocketCentres = new Map<PocketId, Vector3>([...mappings].map(([id, mapping]) => [id, mapping.directionAt([0, 0])]))
  const group = new Group()
  group.name = 'creatures'
  group.add(...residents.map((resident) => resident.rig.root))

  function isNearCharacter(resident: Resident, characterDirection: Vector3 | null) {
    if (!characterDirection) return true
    const reach = pockets[resident.pocketId].kit.flatRadius / SEA_RADIUS + VIEW_HORIZON_RADIANS
    return pocketCentres.get(resident.pocketId)!.angleTo(characterDirection) < reach
  }

  return {
    group,
    residents,
    update(frame: CreatureFrame) {
      const deltaSeconds = MathUtils.clamp(frame.deltaSeconds, 0, MAXIMUM_STEP_SECONDS)
      const characterDirection = frame.characterPosition ? frame.characterPosition.clone().normalize() : null
      for (const resident of residents) {
        resident.wanderer.update(deltaSeconds)
        resident.rig.root.visible = isNearCharacter(resident, characterDirection)
        if (!resident.rig.root.visible) continue
        placeOnGround(resident, mappings.get(resident.pocketId)!)
        resident.rig.pose(resident.wanderer.state, frame.elapsedSeconds, deltaSeconds)
      }
    },
  }
}
