import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { createCreatures, type Resident } from '../src/kalmar/world/creatures/creatures'
import { frameObstacle } from '../src/kalmar/world/creatures/pasture'
import { HARD_SEPARATION_FRACTION } from '../src/kalmar/world/creatures/wanderer'
import { speciesProfiles } from '../src/kalmar/world/creatures/speciesProfiles'
import { placementAxes, placementMapping, unitsInFrame } from '../src/kalmar/world/globe'
import { shoreAt } from '../src/kalmar/world/water'
import { terrainSampleAt } from '../src/kalmar/world/terrain'
import { failureReport, testWorld } from './support/worldFixture'
import { entitiesCutBy, entityShape, posedBody, type EntityShape } from './support/creatureBodies'
import { loadCreatureModelsFromDisk } from './support/creatureModels'

await loadCreatureModelsFromDisk()

const TICK_SECONDS = 1 / 30
const PACING_SHARE_OF_TIME = 0.25
const SIMULATED_SECONDS = 120
const CLEARANCE_TOLERANCE = 1e-6
const OBSTACLE_CHECK_INTERVAL_TICKS = 15
const OBSTACLE_HEIGHT_LIMIT = 1.5
const SPIN_WINDOW_TICKS = 180
const SPIN_ROTATION_RADIANS = Math.PI * 2
const SPIN_MINIMUM_PATH = 0.5
const TURN_TOLERANCE_RADIANS = 0.01

interface Observation {
  worstDepthShortfall: number
  worstObstacleShortfall: number
  worstEntityShortfall: number
  bodyCuts: Set<string>
  worstSeparationShortfall: number
  worstTurn: number
  worstStep: number
  activities: Set<string>
  maximumHeadLowering: number
  maximumHeadYaw: number
  walkedDistance: number
  spinWindows: number
  inWater: boolean
  placementError: number
}

function solidsByPocket() {
  return Object.fromEntries(testWorld().builtPockets.map((built) => [built.id, built.parts.solids]))
}

const solidObstaclesByResident = new Map<Resident, ReturnType<typeof frameObstacle>[]>()

function entityPoints(resident: Resident) {
  const built = testWorld().builtPockets.find((candidate) => candidate.id === resident.pocketId)!
  const axes = placementAxes(built.pocket)
  const { pasture } = resident.habitat
  const points: UnitPoint[] = []
  for (const entity of built.parts.entities) {
    for (let index = 0; index < entity.positions.length; index += 3) {
      const vertex = new Vector3(entity.positions[index], entity.positions[index + 1], entity.positions[index + 2])
      if (vertex.length() - LAND_TOP_RADIUS > OBSTACLE_HEIGHT_LIMIT) continue
      const point = unitsInFrame(axes, vertex)
      const isNearPasture = Math.abs(point[0] - pasture.centre[0]) < pasture.halfEast + 1 && Math.abs(point[1] - pasture.centre[1]) < pasture.halfNorth + 1
      if (isNearPasture) points.push(point)
    }
  }
  return points
}

function isEntityNearPasture(resident: Resident, entity: { positions: number[] }) {
  const built = testWorld().builtPockets.find((candidate) => candidate.id === resident.pocketId)!
  const axes = placementAxes(built.pocket)
  const { pasture } = resident.habitat
  for (let index = 0; index < entity.positions.length; index += 3) {
    const point = unitsInFrame(axes, new Vector3(entity.positions[index], entity.positions[index + 1], entity.positions[index + 2]))
    if (Math.abs(point[0] - pasture.centre[0]) < pasture.halfEast + 1 && Math.abs(point[1] - pasture.centre[1]) < pasture.halfNorth + 1) return true
  }
  return false
}

function nearbyEntityShapes(resident: Resident) {
  const built = testWorld().builtPockets.find((candidate) => candidate.id === resident.pocketId)!
  return built.parts.entities.filter((entity) => isEntityNearPasture(resident, entity)).map(entityShape)
}

function wrappedDifference(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

function simulate() {
  const creatures = createCreatures({ solidsByPocket: solidsByPocket() })
  const { residents } = creatures
  const entities = new Map(residents.map((resident) => [resident, entityPoints(resident)]))
  const entityShapes = new Map(residents.map((resident) => [resident, nearbyEntityShapes(resident)]))
  const observations = new Map<Resident, Observation>()
  const histories = new Map<Resident, { heading: number; rotation: number; point: UnitPoint }[]>()
  for (const resident of residents) {
    observations.set(resident, {
      worstDepthShortfall: 0,
      worstObstacleShortfall: 0,
      worstEntityShortfall: 0,
      bodyCuts: new Set(),
      worstSeparationShortfall: 0,
      worstTurn: 0,
      worstStep: 0,
      activities: new Set(),
      maximumHeadLowering: 0,
      maximumHeadYaw: 0,
      walkedDistance: 0,
      spinWindows: 0,
      inWater: false,
      placementError: 0,
    })
    histories.set(resident, [])
  }
  const tickCount = Math.round(SIMULATED_SECONDS / TICK_SECONDS)
  for (let tick = 0; tick < tickCount; tick++) {
    const before = residents.map((resident) => ({ point: [...resident.wanderer.state.point] as UnitPoint, heading: resident.wanderer.state.heading }))
    creatures.update({ deltaSeconds: TICK_SECONDS, elapsedSeconds: tick * TICK_SECONDS })
    residents.forEach((resident, index) =>
      observe(
        resident,
        before[index],
        tick,
        observations.get(resident)!,
        histories.get(resident)!,
        entities.get(resident)!,
        entityShapes.get(resident)!,
        residents,
      ),
    )
  }
  return { residents, observations }
}

function observe(
  resident: Resident,
  before: { point: UnitPoint; heading: number },
  tick: number,
  observation: Observation,
  history: { heading: number; rotation: number; point: UnitPoint }[],
  entities: UnitPoint[],
  entityShapes: EntityShape[],
  residents: Resident[],
) {
  const { state } = resident.wanderer
  const { radius } = speciesProfiles[resident.species].temperament
  const turn = Math.abs(wrappedDifference(state.heading - before.heading))
  const step = Math.hypot(state.point[0] - before.point[0], state.point[1] - before.point[1])
  observation.worstTurn = Math.max(observation.worstTurn, turn)
  observation.worstStep = Math.max(observation.worstStep, step)
  observation.worstDepthShortfall = Math.max(observation.worstDepthShortfall, radius - resident.habitat.pasture.depthInside(state.point))
  observation.activities.add(state.activity)
  observation.maximumHeadLowering = Math.max(observation.maximumHeadLowering, state.headLowering)
  observation.maximumHeadYaw = Math.max(observation.maximumHeadYaw, Math.abs(state.headYaw))
  observation.walkedDistance = state.walkedDistance
  history.push({ heading: state.heading, rotation: turn, point: [...state.point] })
  if (history.length > SPIN_WINDOW_TICKS) history.shift()
  if (isSpinningOnTheSpot(history)) observation.spinWindows++
  if (tick % OBSTACLE_CHECK_INTERVAL_TICKS !== 0) return
  const obstacles = [...resident.habitat.obstacles, ...solidFrames(resident)]
  for (const obstacle of obstacles)
    observation.worstObstacleShortfall = Math.max(observation.worstObstacleShortfall, radius - obstacle.distanceFrom(state.point))
  for (const entity of entitiesCutBy(posedBody(resident.rig.root), entityShapes)) observation.bodyCuts.add(entity.kind)
  for (const point of entities)
    observation.worstEntityShortfall = Math.max(observation.worstEntityShortfall, radius - Math.hypot(point[0] - state.point[0], point[1] - state.point[1]))
  for (const other of residents) {
    if (other === resident || other.habitat !== resident.habitat) continue
    const separation = speciesProfiles[resident.species].separation * HARD_SEPARATION_FRACTION
    const gap = Math.hypot(other.wanderer.state.point[0] - state.point[0], other.wanderer.state.point[1] - state.point[1])
    observation.worstSeparationShortfall = Math.max(observation.worstSeparationShortfall, separation - gap)
  }
  const direction = placementMapping(testWorld().builtPockets.find((built) => built.id === resident.pocketId)!.pocket).directionAt(state.point)
  if (shoreAt(direction)?.isWater || terrainSampleAt(direction).surface === 'seabed') observation.inWater = true
  observation.placementError = Math.max(
    observation.placementError,
    resident.rig.root.position.distanceTo(direction.clone().multiplyScalar(LAND_TOP_RADIUS + resident.habitat.groundLift)),
  )
}

function solidFrames(resident: Resident) {
  if (!solidObstaclesByResident.has(resident)) {
    const built = testWorld().builtPockets.find((candidate) => candidate.id === resident.pocketId)!
    solidObstaclesByResident.set(
      resident,
      built.parts.solids.map((solid) => frameObstacle(solid.frame)),
    )
  }
  return solidObstaclesByResident.get(resident)!
}

function isSpinningOnTheSpot(history: { rotation: number; point: UnitPoint }[]) {
  if (history.length < SPIN_WINDOW_TICKS) return false
  const rotation = history.reduce((total, entry) => total + entry.rotation, 0)
  const path = history
    .slice(1)
    .reduce((total, entry, index) => total + Math.hypot(entry.point[0] - history[index].point[0], entry.point[1] - history[index].point[1]), 0)
  return rotation > SPIN_ROTATION_RADIANS && path < SPIN_MINIMUM_PATH
}

describe('animated creatures', () => {
  const { residents, observations } = simulate()
  const speciesOf = (species: string) => residents.filter((resident) => resident.species === species)
  const describeResident = (resident: Resident, index: number) => `${resident.species}#${index}`

  test('no animal body ever cuts into a fence, rock or other scene entity', () => {
    const failures = residents.flatMap((resident, index) =>
      [...observations.get(resident)!.bodyCuts].map((kind) => `${describeResident(resident, index)} cut into ${kind}`),
    )
    expect(failures, failureReport('animals whose posed body cut into scene entities', failures)).toEqual([])
  })

  test('a flock of sheep and the djurpark residents exist', () => {
    expect(speciesOf('sheep').length).toBeGreaterThanOrEqual(5)
    expect(speciesOf('sheep').length).toBeLessThanOrEqual(8)
    expect(speciesOf('tiger')).toHaveLength(1)
    expect(speciesOf('zebra')).toHaveLength(1)
    expect(speciesOf('flamingo').length).toBeGreaterThanOrEqual(3)
  })

  test('every animal stays inside its pasture or enclosure', () => {
    const failures = residents.flatMap((resident, index) =>
      observations.get(resident)!.worstDepthShortfall > CLEARANCE_TOLERANCE ? [describeResident(resident, index)] : [],
    )
    expect(failureReport('Animals outside their pasture', failures)).toBe('')
  })

  test('no animal walks into a building, prop or fence', () => {
    const failures = residents.flatMap((resident, index) => {
      const { worstObstacleShortfall, worstEntityShortfall } = observations.get(resident)!
      if (worstObstacleShortfall > CLEARANCE_TOLERANCE)
        return [`${describeResident(resident, index)} entered a solid footprint by ${worstObstacleShortfall.toFixed(2)}`]
      if (worstEntityShortfall > speciesProfiles[resident.species].temperament.radius * 0.35)
        return [`${describeResident(resident, index)} touched a scene entity by ${worstEntityShortfall.toFixed(2)}`]
      return []
    })
    expect(failureReport('Animals inside obstacles', failures)).toBe('')
  })

  test('no animal wades into the sea or a river', () => {
    const failures = residents.flatMap((resident, index) => (observations.get(resident)!.inWater ? [describeResident(resident, index)] : []))
    expect(failureReport('Animals in water', failures)).toBe('')
  })

  test('herd mates keep their distance', () => {
    const failures = residents.flatMap((resident, index) =>
      observations.get(resident)!.worstSeparationShortfall > CLEARANCE_TOLERANCE ? [describeResident(resident, index)] : [],
    )
    expect(failureReport('Animals overlapping', failures)).toBe('')
  })

  test('animals never move faster or turn faster than their gait allows', () => {
    for (const resident of residents) {
      const { temperament } = speciesProfiles[resident.species]
      const observation = observations.get(resident)!
      expect(observation.worstStep).toBeLessThanOrEqual(temperament.walkSpeed * TICK_SECONDS + CLEARANCE_TOLERANCE)
      expect(observation.worstTurn).toBeLessThanOrEqual(temperament.turnRate * TICK_SECONDS + TURN_TOLERANCE_RADIANS)
    }
  })

  test('animals never spin on the spot', () => {
    const failures = residents.flatMap((resident, index) => (observations.get(resident)!.spinWindows > 0 ? [describeResident(resident, index)] : []))
    expect(failureReport('Spinning animals', failures)).toBe('')
  })

  test('sheep wander, graze with their heads down and look around', () => {
    for (const sheep of speciesOf('sheep')) {
      const observation = observations.get(sheep)!
      expect(observation.activities.has('walking')).toBe(true)
      expect(observation.activities.has('grazing')).toBe(true)
      expect(observation.maximumHeadLowering).toBeGreaterThan(0.95)
      expect(observation.maximumHeadYaw).toBeGreaterThan(0.1)
      expect(observation.walkedDistance).toBeGreaterThan(1.5)
    }
  })

  test('the tiger paces its pen and the zebra and flamingos move about', () => {
    const tigerReach = speciesProfiles.tiger.temperament.walkSpeed * SIMULATED_SECONDS
    expect(observations.get(speciesOf('tiger')[0])!.walkedDistance).toBeGreaterThan(tigerReach * PACING_SHARE_OF_TIME)
    expect(observations.get(speciesOf('zebra')[0])!.walkedDistance).toBeGreaterThan(3)
    for (const flamingo of speciesOf('flamingo')) {
      expect(observations.get(flamingo)!.walkedDistance).toBeGreaterThan(0.3)
      expect(observations.get(flamingo)!.maximumHeadLowering).toBeGreaterThan(0.95)
    }
  })

  test('rigs stand on the ground under their wanderer', () => {
    for (const resident of residents) expect(observations.get(resident)!.placementError).toBeLessThan(1e-6)
  })

  test('the same seeds give the same walks', () => {
    const first = createCreatures({ solidsByPocket: solidsByPocket() })
    const second = createCreatures({ solidsByPocket: solidsByPocket() })
    for (let tick = 0; tick < 600; tick++) {
      first.update({ deltaSeconds: TICK_SECONDS, elapsedSeconds: tick * TICK_SECONDS })
      second.update({ deltaSeconds: TICK_SECONDS, elapsedSeconds: tick * TICK_SECONDS })
    }
    first.residents.forEach((resident, index) => expect(resident.wanderer.state.point).toEqual(second.residents[index].wanderer.state.point))
  })
})
