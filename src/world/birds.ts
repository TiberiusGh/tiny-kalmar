import { LAND_TOP_RADIUS, SEA_RADIUS } from '../kalmar/projection'
import { Group, Matrix4, Quaternion, Vector3, type Scene } from 'three'
import { createBirdModel } from './birdModel'

export type BirdKind = 'gull' | 'small'

export interface FlockDefinition {
  centre: Vector3
  radius: number
  height: number
  count: number
  kind: BirdKind
}

interface Bird {
  group: Group
  leftWing: Group
  rightWing: Group
  leftOuterWing: Group
  rightOuterWing: Group
  phase: number
  angularSpeed: number
  radius: number
}

interface Flock {
  kind: BirdKind
  height: number
  up: Vector3
  east: Vector3
  north: Vector3
  birds: Bird[]
}

const birdKindSettings = {
  gull: { angularSpeed: 0.18, flapHertz: 2, flapAmplitude: 0.55 },
  small: { angularSpeed: 0.45, flapHertz: 9, flapAmplitude: 0.8 },
}

const outerWingFlapFactor = 0.6

const flockTangentRadius = SEA_RADIUS
const planetRadius = LAND_TOP_RADIUS
const birdBankAngle = 0.25
const birdAltitudeWaveAmplitude = 0.25
const birdAltitudeWaveSpeed = 1.3

const gullCycleSeconds = 4
const gullGlidingFraction = 0.6
const gullGlideAmplitude = 0.1

const localBankQuaternion = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), birdBankAngle)

export function createBirds(options: { scene: Scene; flocks: FlockDefinition[] }): { update(elapsedSeconds: number): void } {
  const flocks = options.flocks.map((definition) => createFlock(options.scene, definition))
  return {
    update(elapsedSeconds: number): void {
      for (const flock of flocks) {
        for (const bird of flock.birds) {
          updateBird(flock, bird, elapsedSeconds)
        }
      }
    },
  }
}

function createFlock(scene: Scene, definition: FlockDefinition): Flock {
  const frame = createTangentFrame(definition.centre)
  const birds: Bird[] = []
  for (let index = 0; index < definition.count; index += 1) {
    birds.push(createBird(scene, definition, index))
  }
  return { kind: definition.kind, height: definition.height, up: frame.up, east: frame.east, north: frame.north, birds }
}

function createBird(scene: Scene, definition: FlockDefinition, index: number): Bird {
  const model = createBirdModel(definition.kind)
  scene.add(model.root)
  return {
    group: model.root,
    leftWing: model.leftWing,
    rightWing: model.rightWing,
    leftOuterWing: model.leftOuterWing,
    rightOuterWing: model.rightOuterWing,
    phase: (index / definition.count) * Math.PI * 2 + Math.sin(index * 12.9898) * 0.5,
    angularSpeed: birdKindSettings[definition.kind].angularSpeed * (1 + 0.15 * Math.sin(index * 4.1)),
    radius: definition.radius * (0.75 + 0.5 * fractionOf(Math.sin(index * 7.3))),
  }
}

function createTangentFrame(centre: Vector3): { up: Vector3; east: Vector3; north: Vector3 } {
  const up = centre.clone().normalize()
  const reference = Math.abs(up.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = new Vector3().crossVectors(up, reference).normalize()
  const north = new Vector3().crossVectors(east, up)
  return { up, east, north }
}

function fractionOf(value: number): number {
  return value - Math.floor(value)
}

function updateBird(flock: Flock, bird: Bird, elapsedSeconds: number): void {
  const angle = bird.phase + bird.angularSpeed * elapsedSeconds
  const radial = radialDirection(flock, bird, angle)
  const altitude = birdAltitudeWaveAmplitude * Math.sin(elapsedSeconds * birdAltitudeWaveSpeed + bird.phase)
  bird.group.position.copy(radial).multiplyScalar(planetRadius + flock.height + altitude)
  applyOrientation(bird, travelDirection(flock, angle), radial)
  applyWingFlap(bird, wingFlapAngle(flock.kind, bird.phase, elapsedSeconds))
}

function radialDirection(flock: Flock, bird: Bird, angle: number): Vector3 {
  const offset = flock.east.clone().multiplyScalar(Math.cos(angle)).addScaledVector(flock.north, Math.sin(angle))
  return flock.up
    .clone()
    .addScaledVector(offset, bird.radius / flockTangentRadius)
    .normalize()
}

function travelDirection(flock: Flock, angle: number): Vector3 {
  return flock.north.clone().multiplyScalar(Math.cos(angle)).addScaledVector(flock.east, -Math.sin(angle)).normalize()
}

function applyOrientation(bird: Bird, forward: Vector3, up: Vector3): void {
  const sideways = new Vector3().crossVectors(forward, up)
  const basis = new Matrix4().makeBasis(forward, up, sideways)
  bird.group.quaternion.setFromRotationMatrix(basis)
  bird.group.quaternion.multiply(localBankQuaternion)
}

function applyWingFlap(bird: Bird, wingAngle: number): void {
  bird.leftWing.rotation.x = wingAngle
  bird.rightWing.rotation.x = -wingAngle
  bird.leftOuterWing.rotation.x = wingAngle * outerWingFlapFactor
  bird.rightOuterWing.rotation.x = -wingAngle * outerWingFlapFactor
}

function wingFlapAngle(kind: BirdKind, phase: number, elapsedSeconds: number): number {
  const amplitude = wingFlapAmplitude(kind, phase, elapsedSeconds)
  return amplitude * Math.sin(elapsedSeconds * birdKindSettings[kind].flapHertz * Math.PI * 2 + phase)
}

function wingFlapAmplitude(kind: BirdKind, phase: number, elapsedSeconds: number): number {
  if (kind === 'small') {
    return birdKindSettings.small.flapAmplitude
  }
  const cycleTime = (elapsedSeconds + phase) % gullCycleSeconds
  const glideEnd = gullCycleSeconds * gullGlidingFraction
  if (cycleTime < glideEnd) {
    return gullGlideAmplitude
  }
  const flapProgress = (cycleTime - glideEnd) / (gullCycleSeconds - glideEnd)
  return gullGlideAmplitude + (birdKindSettings.gull.flapAmplitude - gullGlideAmplitude) * Math.sin(flapProgress * Math.PI)
}
