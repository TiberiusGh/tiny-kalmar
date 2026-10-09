import { BoxGeometry, Color } from 'three'
import { paintedGeometry } from '../meshParts'
import { LAND_TOP_RADIUS, METRES_PER_UNIT, SEA_RADIUS } from '../projection'
import { lineToUnits, ribbonGeometry, type UnitPoint } from '../sphericalGeometry'
import { kalmarWorld, type KalmarRoad } from '../worldData'
import { offsetPolyline, samplesAlong, solidBand, surfacePlacement } from './solidBand'

const DECK_HEIGHT = 0.1
const MINIMUM_FOOTBRIDGE_WIDTH = 1.4
const DECK_LANDING_EXTENSION = 1
const RAIL_END_TRIM = 0.4
const MINIMUM_ROAD_BRIDGE_WIDTH = 1.6
const RAIL_THICKNESS = 0.14
const RAIL_HEIGHT = 0.42
const RAIL_DEPTH_BELOW_SEA = 0.2
const POST_SPACING = 1.3
const POST_SIZE = 0.22
const POST_HEIGHT = 0.62
const ROAD_BRIDGE_KINDS = ['secondary', 'tertiary', 'residential', 'unclassified', 'pedestrian', 'living_street']

function isRoadBridge(road: KalmarRoad) {
  return ROAD_BRIDGE_KINDS.includes(road.kind)
}

function bridgeWidth(road: KalmarRoad) {
  const minimumWidth = isRoadBridge(road) ? MINIMUM_ROAD_BRIDGE_WIDTH : MINIMUM_FOOTBRIDGE_WIDTH
  return Math.max(road.widthMetres / METRES_PER_UNIT, minimumWidth)
}

function bridgeColors(road: KalmarRoad) {
  if (isRoadBridge(road)) return { deck: new Color('#bdb19b'), rail: new Color('#968a76'), railTop: new Color('#cfc4ad'), post: new Color('#d9cfba') }
  return { deck: new Color('#b98558'), rail: new Color('#8a5d3b'), railTop: new Color('#a97650'), post: new Color('#c99a6c') }
}

function postGeometries(edge: UnitPoint[], postColor: Color) {
  return samplesAlong(edge, POST_SPACING).map((sample) => {
    const placement = surfacePlacement(sample.point, sample.forward, LAND_TOP_RADIUS + DECK_HEIGHT)
    const post = new BoxGeometry(POST_SIZE, POST_HEIGHT, POST_SIZE).toNonIndexed().translate(0, POST_HEIGHT / 2, 0)
    post.deleteAttribute('uv')
    return paintedGeometry(post.applyMatrix4(placement), postColor)
  })
}

function extendedEnd(from: UnitPoint, to: UnitPoint, distance: number): UnitPoint {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  return [to[0] + ((to[0] - from[0]) / length) * distance, to[1] + ((to[1] - from[1]) / length) * distance]
}

function lineWithExtendedEnds(line: UnitPoint[], distance: number) {
  const start = extendedEnd(line[1], line[0], distance)
  const end = extendedEnd(line[line.length - 2], line[line.length - 1], distance)
  return [start, ...line.slice(1, -1), end]
}

function bridgeGeometries(road: KalmarRoad) {
  const line = lineToUnits(road.points)
  const width = bridgeWidth(road)
  const colors = bridgeColors(road)
  const deckLine = lineWithExtendedEnds(line, DECK_LANDING_EXTENSION)
  const railLine = lineWithExtendedEnds(line, -RAIL_END_TRIM)
  const deck = paintedGeometry(ribbonGeometry(deckLine, width, LAND_TOP_RADIUS + DECK_HEIGHT, 2), colors.deck)
  const railEdges = [-1, 1].map((side) => offsetPolyline(railLine, side * (width / 2 - RAIL_THICKNESS / 2)))
  const rails = railEdges.flatMap((edge) =>
    solidBand(edge, {
      thickness: RAIL_THICKNESS,
      bottomRadius: SEA_RADIUS - RAIL_DEPTH_BELOW_SEA,
      topRadius: LAND_TOP_RADIUS + DECK_HEIGHT + RAIL_HEIGHT,
      sideColor: colors.rail,
      topColor: colors.railTop,
    }),
  )
  const posts = railEdges.flatMap((edge) => postGeometries(edge, colors.post))
  return { deck, railings: [...rails, ...posts] }
}

export function allBridgeGeometries() {
  const bridges = kalmarWorld.roads.filter((road) => road.bridge).map(bridgeGeometries)
  return { decks: bridges.map((bridge) => bridge.deck), railings: bridges.flatMap((bridge) => bridge.railings) }
}
