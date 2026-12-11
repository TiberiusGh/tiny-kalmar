import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshToonMaterial, Quaternion, Vector3, type Scene } from 'three'
import { createSeededRandom } from './seededRandom'

export interface LeafSource {
  centre: Vector3
  radius: number
  color: Color
}

interface FallingLeaf {
  mesh: Mesh
  start: Vector3
  up: Vector3
  side: Vector3
  ageSeconds: number
  lifeSeconds: number
  fallSpeed: number
  flutterPhase: number
  restingSeconds: number
}

const LEAF_POOL_SIZE = 14
const SPAWN_DISTANCE = 12
const LEAVES_PER_SECOND = 0.9
const FALL_SPEED_RANGE: [number, number] = [0.25, 0.42]
const FLUTTER_AMPLITUDE = 0.22
const FLUTTER_SPEED = 2.6
const RESTING_SECONDS = 2.5
const LEAF_SEED = 4411

function leafGeometry() {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, -0.06, 0.035, 0, 0, 0, 0, 0.06, -0.035, 0, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.computeVertexNormals()
  return geometry
}

function tangentSide(up: Vector3) {
  const helper = Math.abs(up.y) < 0.95 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(helper, up).normalize()
}

export function createFallingLeaves(options: { scene: Scene; sources: LeafSource[]; leafColor: string; groundRadiusAt: (direction: Vector3) => number }) {
  const random = createSeededRandom(LEAF_SEED)
  const geometry = leafGeometry()
  const leaves: FallingLeaf[] = Array.from({ length: LEAF_POOL_SIZE }, () => {
    const mesh = new Mesh(geometry, new MeshToonMaterial({ color: new Color(options.leafColor), side: DoubleSide }))
    mesh.visible = false
    mesh.userData.excludeFromOutline = true
    options.scene.add(mesh)
    return {
      mesh,
      start: new Vector3(),
      up: new Vector3(),
      side: new Vector3(),
      ageSeconds: 0,
      lifeSeconds: 0,
      fallSpeed: 0,
      flutterPhase: 0,
      restingSeconds: 0,
    }
  })
  let spawnCredit = 0

  function nearbySource(playerPosition: Vector3) {
    const nearby = options.sources.filter((source) => source.centre.distanceTo(playerPosition) < SPAWN_DISTANCE)
    if (nearby.length === 0) return undefined
    return nearby[Math.floor(random.next() * nearby.length)]
  }

  function launch(leaf: FallingLeaf, source: LeafSource) {
    const up = source.centre.clone().normalize()
    const side = tangentSide(up)
    const forward = new Vector3().crossVectors(up, side)
    const angle = random.next() * Math.PI * 2
    leaf.start
      .copy(source.centre)
      .addScaledVector(side, Math.cos(angle) * source.radius * 0.8)
      .addScaledVector(forward, Math.sin(angle) * source.radius * 0.8)
    leaf.up.copy(up)
    leaf.side.copy(side)
    leaf.ageSeconds = 0
    leaf.restingSeconds = 0
    leaf.fallSpeed = FALL_SPEED_RANGE[0] + random.next() * (FALL_SPEED_RANGE[1] - FALL_SPEED_RANGE[0])
    leaf.flutterPhase = random.next() * Math.PI * 2
    ;(leaf.mesh.material as MeshToonMaterial).color.copy(source.color)
    leaf.mesh.visible = true
  }

  function place(leaf: FallingLeaf) {
    const flutter = Math.sin(leaf.ageSeconds * FLUTTER_SPEED + leaf.flutterPhase) * FLUTTER_AMPLITUDE
    const position = leaf.start
      .clone()
      .addScaledVector(leaf.up, -leaf.fallSpeed * leaf.ageSeconds)
      .addScaledVector(leaf.side, flutter)
    const groundRadius = options.groundRadiusAt(position.clone().normalize()) + 0.02
    const hasLanded = position.length() <= groundRadius
    if (hasLanded) position.setLength(groundRadius)
    leaf.mesh.position.copy(position)
    const tilt = hasLanded ? 0 : Math.sin(leaf.ageSeconds * FLUTTER_SPEED * 1.3 + leaf.flutterPhase) * 0.9
    leaf.mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), leaf.up).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt))
    return hasLanded
  }

  function updateLeaf(leaf: FallingLeaf, deltaSeconds: number) {
    if (!leaf.mesh.visible) return
    leaf.ageSeconds += deltaSeconds
    if (!place(leaf)) return
    leaf.restingSeconds += deltaSeconds
    if (leaf.restingSeconds > RESTING_SECONDS) leaf.mesh.visible = false
  }

  function update(frame: { deltaSeconds: number; playerPosition: Vector3 }) {
    leaves.forEach((leaf) => updateLeaf(leaf, frame.deltaSeconds))
    spawnCredit += frame.deltaSeconds * LEAVES_PER_SECOND
    if (spawnCredit < 1) return
    spawnCredit -= 1
    const freeLeaf = leaves.find((leaf) => !leaf.mesh.visible)
    const source = nearbySource(frame.playerPosition)
    if (freeLeaf && source) launch(freeLeaf, source)
  }

  return { update }
}
