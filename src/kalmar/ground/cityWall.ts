import { BoxGeometry, Color, ConeGeometry, type BufferGeometry } from 'three'
import { paintedGeometry } from '../meshParts'
import { LAND_TOP_RADIUS } from '../projection'
import { lineToUnits, type UnitPoint } from '../sphericalGeometry'
import { kalmarWorld, type LocalPoint } from '../worldData'
import { samplesAlong, solidBand, surfacePlacement } from './solidBand'

const WALL_COLOR = new Color('#a89b86')
const WALL_TOP_COLOR = new Color('#d8ceb8')
const MERLON_COLOR = new Color('#c2b69e')
const GATE_POST_COLOR = new Color('#cbbfa6')
const GATE_ROOF_COLOR = new Color('#b4604b')
const WALL_HEIGHT = 1.2
const WALL_THICKNESS = 0.8
const WALL_SINK_DEPTH = 0.3
const MERLON_SPACING = 0.85
const MERLON_SIZE = { length: 0.42, height: 0.3, depth: 0.22 }
const MERLON_LATERAL_OFFSET = WALL_THICKNESS / 2 - MERLON_SIZE.depth / 2 - 0.02
const GATE_POST_SIZE = { across: 1.1, along: 0.7, height: 2.2 }
const GATE_ROOF_HEIGHT = 0.55

function unpainted(geometry: BufferGeometry) {
  const nonIndexed = geometry.toNonIndexed()
  nonIndexed.deleteAttribute('uv')
  return nonIndexed
}

function merlonGeometries(line: UnitPoint[]) {
  const topRadius = LAND_TOP_RADIUS + WALL_HEIGHT
  return samplesAlong(line, MERLON_SPACING).flatMap((sample) => {
    const placement = surfacePlacement(sample.point, sample.forward, topRadius)
    return [-1, 1].map((side) => {
      const box = new BoxGeometry(MERLON_SIZE.depth, MERLON_SIZE.height, MERLON_SIZE.length)
      box.translate(side * MERLON_LATERAL_OFFSET, MERLON_SIZE.height / 2, 0)
      return paintedGeometry(unpainted(box).applyMatrix4(placement), MERLON_COLOR)
    })
  })
}

function gatePostGeometries(point: UnitPoint, inwardForward: UnitPoint) {
  const inwardPoint: UnitPoint = [point[0] + inwardForward[0] * GATE_POST_SIZE.along / 2, point[1] + inwardForward[1] * GATE_POST_SIZE.along / 2]
  const placement = surfacePlacement(inwardPoint, inwardForward, LAND_TOP_RADIUS - WALL_SINK_DEPTH)
  const post = new BoxGeometry(GATE_POST_SIZE.across, GATE_POST_SIZE.height, GATE_POST_SIZE.along).translate(0, GATE_POST_SIZE.height / 2, 0)
  const roof = new ConeGeometry(GATE_POST_SIZE.across * 0.78, GATE_ROOF_HEIGHT, 4).rotateY(Math.PI / 4).translate(0, GATE_POST_SIZE.height + GATE_ROOF_HEIGHT / 2, 0)
  return [
    paintedGeometry(unpainted(post).applyMatrix4(placement), GATE_POST_COLOR),
    paintedGeometry(unpainted(roof).applyMatrix4(placement), GATE_ROOF_COLOR),
  ]
}

function gatePostsAtEnds(line: UnitPoint[]) {
  const first = line[0]
  const second = line[1]
  const last = line[line.length - 1]
  const beforeLast = line[line.length - 2]
  const startForward = normalized([second[0] - first[0], second[1] - first[1]])
  const endForward = normalized([beforeLast[0] - last[0], beforeLast[1] - last[1]])
  return [...gatePostGeometries(first, startForward), ...gatePostGeometries(last, endForward)]
}

function normalized(vector: UnitPoint): UnitPoint {
  const length = Math.hypot(vector[0], vector[1]) || 1
  return [vector[0] / length, vector[1] / length]
}

function wallPieceGeometries(wallPiece: LocalPoint[]) {
  const line = lineToUnits(wallPiece)
  const body = solidBand(line, {
    thickness: WALL_THICKNESS,
    bottomRadius: LAND_TOP_RADIUS - WALL_SINK_DEPTH,
    topRadius: LAND_TOP_RADIUS + WALL_HEIGHT,
    sideColor: WALL_COLOR,
    topColor: WALL_TOP_COLOR,
  })
  return [...body, ...merlonGeometries(line), ...gatePostsAtEnds(line)]
}

export function cityWallGeometries() {
  return kalmarWorld.walls.flatMap(wallPieceGeometries)
}
