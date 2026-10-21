import { Color, Vector3 } from 'three'
import { lathe, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { rod, rodPath } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob, stripedCone } from './shapes'

export const SLIDE_TOWER: UnitPoint = [3.4, 4.3]
const SLIDE_POOL_ENTRY_DIRECTION_RADIANS = Math.atan2(3.7 - SLIDE_TOWER[1], 1.9 - SLIDE_TOWER[0])
const TOWER_RADIUS = 0.3
const PLATFORM_RADIUS = 0.5
const PLATFORM_HEIGHT = 2.3
const STEPS_PER_TURN = 10
const TUBE_RADIUS = 0.085
const STRUT_EVERY_NTH_POINT = 3

interface SlideSpec {
  helixRadius: number
  turns: number
  endHeight: number
  mouth: UnitPoint
  color: Color
}

const SLIDES: SlideSpec[] = [
  { helixRadius: 0.74, turns: 1.5, endHeight: 0.5, mouth: [2.5, 3.85], color: new Color('#2d7dd2') },
  { helixRadius: 0.58, turns: 1.0, endHeight: 0.45, mouth: [2.65, 3.5], color: new Color('#58a9ee') },
]

const COLORS = {
  tower: new Color('#f4f1e8'),
  platform: new Color('#c8453d'),
  strut: new Color('#e8e3d4'),
  canopy: [new Color('#f5c542'), new Color('#f4f1e8')],
}

function helixPoints(spec: SlideSpec): { point: UnitPoint; height: number }[] {
  const stepCount = Math.round(spec.turns * STEPS_PER_TURN)
  const endAngle = SLIDE_POOL_ENTRY_DIRECTION_RADIANS
  const startAngle = endAngle - spec.turns * Math.PI * 2
  return Array.from({ length: stepCount + 1 }, (_, step) => {
    const progress = step / stepCount
    const angle = startAngle + progress * spec.turns * Math.PI * 2
    return {
      point: [SLIDE_TOWER[0] + Math.cos(angle) * spec.helixRadius, SLIDE_TOWER[1] + Math.sin(angle) * spec.helixRadius],
      height: PLATFORM_HEIGHT - 0.05 - progress * (PLATFORM_HEIGHT - 0.05 - spec.endHeight),
    }
  })
}

function tubePath(spec: SlideSpec) {
  const helix = helixPoints(spec)
  const last = helix[helix.length - 1]
  const halfway: UnitPoint = [(last.point[0] + spec.mouth[0]) / 2, (last.point[1] + spec.mouth[1]) / 2]
  return [...helix, { point: halfway, height: spec.endHeight * 0.55 }, { point: spec.mouth, height: 0.1 }]
}

function addStruts(parts: PocketParts, path: ReturnType<typeof tubePath>) {
  path.forEach(({ point, height }, index) => {
    if (index % STRUT_EVERY_NTH_POINT !== 1 || index >= path.length - 3) return
    const towardTower = Math.atan2(SLIDE_TOWER[1] - point[1], SLIDE_TOWER[0] - point[0])
    const towerSurface: UnitPoint = [SLIDE_TOWER[0] - Math.cos(towardTower) * TOWER_RADIUS, SLIDE_TOWER[1] - Math.sin(towardTower) * TOWER_RADIUS]
    rod(parts.structure, surfacePoint(towerSurface, height), surfacePoint(point, height), 0.022, COLORS.strut, 3)
    if (height < 1.2) rod(parts.structure, surfacePoint(point, 0), surfacePoint(point, height), 0.03, COLORS.strut, 4)
  })
}

function addSlide(parts: PocketParts, spec: SlideSpec) {
  const path = tubePath(spec)
  const positions: Vector3[] = path.map(({ point, height }) => surfacePoint(point, height))
  rodPath(parts.structure, positions, TUBE_RADIUS, spec.color, 8)
  for (const { point, height } of path) blob(parts.structure, point, height, TUBE_RADIUS * 1.02, TUBE_RADIUS * 1.02, spec.color, 6)
  addStruts(parts, path)
  const start = path[0]
  rod(parts.structure, surfacePoint(SLIDE_TOWER, PLATFORM_HEIGHT - 0.05), surfacePoint(start.point, start.height), 0.05, spec.color, 6)
}

function addTower(parts: PocketParts) {
  lathe(parts.structure, SLIDE_TOWER, [{ radius: TOWER_RADIUS, height: 0 }, { radius: TOWER_RADIUS, height: PLATFORM_HEIGHT }], 8, COLORS.tower)
  lathe(parts.structure, SLIDE_TOWER, [{ radius: PLATFORM_RADIUS, height: PLATFORM_HEIGHT - 0.1 }, { radius: PLATFORM_RADIUS, height: PLATFORM_HEIGHT }, { radius: 0, height: PLATFORM_HEIGHT }], 8, COLORS.platform)
  for (let post = 0; post < 4; post++) {
    const angle = (post / 4) * Math.PI * 2 + Math.PI / 4
    const base: UnitPoint = [SLIDE_TOWER[0] + Math.cos(angle) * 0.44, SLIDE_TOWER[1] + Math.sin(angle) * 0.44]
    rod(parts.structure, surfacePoint(base, PLATFORM_HEIGHT), surfacePoint(base, PLATFORM_HEIGHT + 0.6), 0.03, COLORS.tower, 4)
  }
  stripedCone(parts.structure, SLIDE_TOWER, 0.65, PLATFORM_HEIGHT + 0.6, PLATFORM_HEIGHT + 0.95, COLORS.canopy, 8)
}

export function addSpiralSlides(parts: PocketParts) {
  asEntity('ride', () => {
    addTower(parts)
    for (const spec of SLIDES) addSlide(parts, spec)
  })
}
