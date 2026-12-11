import { Color, Vector3 } from 'three'
import { lathe, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { rod, rodPath } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob, stripedCone } from './shapes'

const TOWER_RADIUS = 0.28
const TOWER_SEGMENTS = 16
const PLATFORM_RADIUS = 0.48
const CANOPY_POST_RADIUS = 0.42
const PLATFORM_HEIGHT = 2.3
const CANOPY_EAVE = PLATFORM_HEIGHT + 0.6
const CANOPY_APEX = PLATFORM_HEIGHT + 0.95
const CANOPY_RADIUS = 0.6
const SLIDE_START_HEIGHT = PLATFORM_HEIGHT - 0.05
const HELIX_RADIUS = 0.68
const DROP_PER_TURN = 1.17
const STEPS_PER_TURN = 12
const TUBE_RADIUS = 0.085
const STRUT_EVERY_NTH_POINT = 3
const RUN_OUT_STEPS = 4

interface SlideSpec {
  endAngleOffset: number
  endHeight: number
  mouthAcross: number
  color: Color
}

interface PathPoint {
  point: UnitPoint
  height: number
}

const SLIDES: SlideSpec[] = [
  { endAngleOffset: 0.4, endHeight: 0.45, mouthAcross: -0.17, color: new Color('#2d7dd2') },
  { endAngleOffset: -0.4, endHeight: 1.18, mouthAcross: 0.17, color: new Color('#58a9ee') },
]

const COLORS = {
  tower: new Color('#f4f1e8'),
  platform: new Color('#c8453d'),
  strut: new Color('#e8e3d4'),
  canopy: [new Color('#f5c542'), new Color('#f4f1e8')],
}

function pointAround(centre: UnitPoint, angle: number, radius: number): UnitPoint {
  return [centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius]
}

function angleToward(from: UnitPoint, to: UnitPoint) {
  return Math.atan2(to[1] - from[1], to[0] - from[0])
}

function helixPoints(tower: UnitPoint, endAngle: number, endHeight: number): PathPoint[] {
  const turns = (SLIDE_START_HEIGHT - endHeight) / DROP_PER_TURN
  const stepCount = Math.round(turns * STEPS_PER_TURN)
  return Array.from({ length: stepCount + 1 }, (_, step) => {
    const progress = step / stepCount
    const angle = endAngle - (1 - progress) * turns * Math.PI * 2
    return { point: pointAround(tower, angle, HELIX_RADIUS), height: SLIDE_START_HEIGHT - progress * (SLIDE_START_HEIGHT - endHeight) }
  })
}

function mouthPoint(tower: UnitPoint, pool: UnitPoint, across: number): UnitPoint {
  const towardTower = angleToward(pool, tower)
  const nearSide = pointAround(pool, towardTower, 0.3)
  return pointAround(nearSide, towardTower + Math.PI / 2, across)
}

function runOutPoints(from: PathPoint, mouth: UnitPoint): PathPoint[] {
  const mouthHeight = TUBE_RADIUS + 0.01
  return Array.from({ length: RUN_OUT_STEPS }, (_, step) => {
    const progress = (step + 1) / RUN_OUT_STEPS
    const easedDrop = progress * progress * (3 - 2 * progress)
    return {
      point: [from.point[0] + (mouth[0] - from.point[0]) * progress, from.point[1] + (mouth[1] - from.point[1]) * progress],
      height: from.height - (from.height - mouthHeight) * easedDrop,
    }
  })
}

function tubePath(tower: UnitPoint, pool: UnitPoint, spec: SlideSpec): PathPoint[] {
  const endAngle = angleToward(tower, pool) + spec.endAngleOffset
  const helix = helixPoints(tower, endAngle, spec.endHeight)
  const platformEdge = { point: pointAround(tower, angleToward(tower, helix[0].point), PLATFORM_RADIUS), height: SLIDE_START_HEIGHT }
  return [platformEdge, ...helix, ...runOutPoints(helix[helix.length - 1], mouthPoint(tower, pool, spec.mouthAcross))]
}

function addStruts(parts: PocketParts, tower: UnitPoint, path: PathPoint[], color: Color) {
  path.slice(1, -RUN_OUT_STEPS).forEach(({ point, height }, index) => {
    if (index % STRUT_EVERY_NTH_POINT !== 1) return
    const towerSurface = pointAround(tower, angleToward(tower, point), TOWER_RADIUS)
    rod(parts.structure, surfacePoint(towerSurface, height), surfacePoint(point, height), 0.022, color, 3)
  })
}

function addSlide(parts: PocketParts, tower: UnitPoint, pool: UnitPoint, spec: SlideSpec) {
  const path = tubePath(tower, pool, spec)
  const positions: Vector3[] = path.map(({ point, height }) => surfacePoint(point, height))
  asEntity('slide', () => {
    rodPath(parts.structure, positions, TUBE_RADIUS, spec.color, 8)
    for (const { point, height } of path.slice(1)) blob(parts.structure, point, height, TUBE_RADIUS * 1.02, TUBE_RADIUS * 1.02, spec.color, 6)
    addStruts(parts, tower, path, COLORS.strut)
  })
}

function canopyUndersideHeight(radius: number) {
  return CANOPY_EAVE + (CANOPY_APEX - CANOPY_EAVE) * (1 - radius / CANOPY_RADIUS)
}

function addTower(parts: PocketParts, tower: UnitPoint) {
  asEntity('slideTower', () => {
    lathe(
      parts.structure,
      tower,
      [
        { radius: TOWER_RADIUS, height: 0 },
        { radius: TOWER_RADIUS, height: PLATFORM_HEIGHT },
      ],
      TOWER_SEGMENTS,
      COLORS.tower,
    )
    lathe(
      parts.structure,
      tower,
      [
        { radius: PLATFORM_RADIUS, height: PLATFORM_HEIGHT - 0.1 },
        { radius: PLATFORM_RADIUS, height: PLATFORM_HEIGHT },
        { radius: 0, height: PLATFORM_HEIGHT },
      ],
      TOWER_SEGMENTS,
      COLORS.platform,
    )
    for (let post = 0; post < 4; post++) {
      const base = pointAround(tower, (post / 4) * Math.PI * 2 + Math.PI / 4, CANOPY_POST_RADIUS)
      rod(parts.structure, surfacePoint(base, PLATFORM_HEIGHT), surfacePoint(base, canopyUndersideHeight(CANOPY_POST_RADIUS)), 0.03, COLORS.tower, 4)
    }
    stripedCone(parts.structure, tower, CANOPY_RADIUS, CANOPY_EAVE, CANOPY_APEX, COLORS.canopy, 8)
  })
}

export function addSpiralSlides(parts: PocketParts, tower: UnitPoint, pool: UnitPoint) {
  for (const spec of SLIDES) addSlide(parts, tower, pool, spec)
  addTower(parts, tower)
}
