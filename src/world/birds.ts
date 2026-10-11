import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Quaternion, Vector3, type Scene } from 'three'
import { toonMaterial } from '../render/toonMaterial'

export type BirdKind = 'gull' | 'small'

export interface FlockDefinition {
  centre: Vector3
  radius: number
  height: number
  count: number
  kind: BirdKind
}

interface BirdAssets {
  bodyGeometry: BufferGeometry
  leftWingGeometry: BufferGeometry
  rightWingGeometry: BufferGeometry
  bodyMaterial: ReturnType<typeof toonMaterial>
  wingMaterial: ReturnType<typeof toonMaterial>
}

interface Bird {
  group: Group
  leftWing: Mesh
  rightWing: Mesh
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
  gull: { bodyScale: 1, wingSpan: 0.62, angularSpeed: 0.18, flapHertz: 2, flapAmplitude: 0.55 },
  small: { bodyScale: 0.45, wingSpan: 0.26, angularSpeed: 0.45, flapHertz: 9, flapAmplitude: 0.8 },
}

const birdColours: Record<BirdKind, { body: string; wing: string }> = {
  gull: { body: '#f4f4f0', wing: '#c9cdd2' },
  small: { body: '#4a4a52', wing: '#4a4a52' },
}

const bodyLength = 0.28
const bodyHeight = 0.07
const bodyWidth = 0.08
const wingSweep = -0.12
const wingTipFraction = 0.6

const flockTangentRadius = 25
const planetRadius = 25.6
const birdBankAngle = 0.25
const birdAltitudeWaveAmplitude = 0.25
const birdAltitudeWaveSpeed = 1.3

const gullCycleSeconds = 4
const gullGlidingFraction = 0.6
const gullGlideAmplitude = 0.1

const localBankQuaternion = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), birdBankAngle)

export function createBirds(options: { scene: Scene; flocks: FlockDefinition[] }): { update(elapsedSeconds: number): void } {
  const assets = { gull: createAssets('gull'), small: createAssets('small') }
  const flocks = options.flocks.map((definition) => createFlock(options.scene, definition, assets[definition.kind]))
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

function createAssets(kind: BirdKind): BirdAssets {
  const settings = birdKindSettings[kind]
  const colours = birdColours[kind]
  const scale = settings.bodyScale
  return {
    bodyGeometry: new BoxGeometry(bodyLength * scale, bodyHeight * scale, bodyWidth * scale),
    leftWingGeometry: createWingGeometry(settings.wingSpan, false),
    rightWingGeometry: createWingGeometry(settings.wingSpan, true),
    bodyMaterial: toonMaterial({ color: colours.body, variation: 'none' }),
    wingMaterial: toonMaterial({ color: colours.wing, variation: 'none' }),
  }
}

function createWingGeometry(wingSpan: number, mirrored: boolean): BufferGeometry {
  const tip = wingSpan / 2
  const trailingTip = tip * wingTipFraction
  const positions = mirrored
    ? [0, 0, 0, wingSweep, 0, -trailingTip, 0, 0, -tip]
    : [0, 0, 0, 0, 0, tip, wingSweep, 0, trailingTip]
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

function createFlock(scene: Scene, definition: FlockDefinition, assets: BirdAssets): Flock {
  const frame = createTangentFrame(definition.centre)
  const birds: Bird[] = []
  for (let index = 0; index < definition.count; index += 1) {
    birds.push(createBird(scene, definition, index, assets))
  }
  return { kind: definition.kind, height: definition.height, up: frame.up, east: frame.east, north: frame.north, birds }
}

function createBird(scene: Scene, definition: FlockDefinition, index: number, assets: BirdAssets): Bird {
  const group = new Group()
  const leftWing = new Mesh(assets.leftWingGeometry, assets.wingMaterial)
  const rightWing = new Mesh(assets.rightWingGeometry, assets.wingMaterial)
  group.add(new Mesh(assets.bodyGeometry, assets.bodyMaterial), leftWing, rightWing)
  scene.add(group)
  return {
    group,
    leftWing,
    rightWing,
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
  const wingAngle = wingFlapAngle(flock.kind, bird.phase, elapsedSeconds)
  bird.leftWing.rotation.x = wingAngle
  bird.rightWing.rotation.x = -wingAngle
}

function radialDirection(flock: Flock, bird: Bird, angle: number): Vector3 {
  const offset = flock.east.clone().multiplyScalar(Math.cos(angle)).addScaledVector(flock.north, Math.sin(angle))
  return flock.up.clone().addScaledVector(offset, bird.radius / flockTangentRadius).normalize()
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
