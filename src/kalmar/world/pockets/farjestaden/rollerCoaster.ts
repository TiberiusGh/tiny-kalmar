import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addSlantedBox } from '../../slantedBox'

interface TrackNode {
  point: UnitPoint
  height: number
}

const TRACK_NODES: TrackNode[] = [
  { point: [2.7, -4.0], height: 0.4 },
  { point: [3.7, -4.3], height: 1.4 },
  { point: [4.6, -3.5], height: 2.5 },
  { point: [4.7, -2.4], height: 1.3 },
  { point: [4.1, -1.5], height: 2 },
  { point: [3.2, -1.6], height: 1 },
  { point: [2.6, -2.6], height: 1.7 },
  { point: [2.5, -3.4], height: 0.8 },
]
const TRACK_HALF_WIDTH = 0.16
const TRACK_HALF_THICKNESS = 0.05
const SUPPORT_MINIMUM_HEIGHT = 0.7
const SUPPORT_HALF_SIZE = 0.05
const CAR_NODE_INDEX = 2

const TRACK_COLOR = new Color('#d9544c')
const SUPPORT_COLOR = new Color('#f5c542')
const CAR_COLOR = new Color('#4fa7d9')

function addTrackSegment(parts: PocketParts, from: TrackNode, to: TrackNode) {
  const length = Math.hypot(to.point[0] - from.point[0], to.point[1] - from.point[1])
  const heightAt = (offset: number) => (point: UnitPoint) => {
    const progress = ((point[0] - from.point[0]) * (to.point[0] - from.point[0]) + (point[1] - from.point[1]) * (to.point[1] - from.point[1])) / (length * length)
    return from.height + progress * (to.height - from.height) + offset
  }
  addSlantedBox(parts.structure, {
    start: from.point,
    end: to.point,
    halfWidth: TRACK_HALF_WIDTH,
    bottomHeightAt: heightAt(-TRACK_HALF_THICKNESS),
    topHeightAt: heightAt(TRACK_HALF_THICKNESS),
    sideColor: TRACK_COLOR,
    topColor: TRACK_COLOR,
    hasEndCaps: true,
  })
}

function addSupport(parts: PocketParts, node: TrackNode) {
  if (node.height < SUPPORT_MINIMUM_HEIGHT) return
  prism(parts.structure, frameAt(node.point, SUPPORT_HALF_SIZE, SUPPORT_HALF_SIZE), 0, node.height - TRACK_HALF_THICKNESS, SUPPORT_COLOR, SUPPORT_COLOR)
}

function addCar(parts: PocketParts, node: TrackNode) {
  const top = node.height + TRACK_HALF_THICKNESS
  prism(parts.structure, frameAt(node.point, 0.16, 0.1, 40), top, top + 0.2, CAR_COLOR, CAR_COLOR)
}

export function addRollerCoaster(parts: PocketParts) {
  asEntity('ride', () => {
    TRACK_NODES.forEach((node, index) => {
      addTrackSegment(parts, node, TRACK_NODES[(index + 1) % TRACK_NODES.length])
      addSupport(parts, node)
    })
    addCar(parts, TRACK_NODES[CAR_NODE_INDEX])
  })
}
