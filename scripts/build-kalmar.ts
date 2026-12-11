import { readFileSync, writeFileSync } from 'node:fs'
import polygonClipping from 'polygon-clipping'
import type { MultiPolygon, Polygon, Ring } from 'polygon-clipping'

type Point = [number, number]

interface OsmGeometryPoint {
  lat: number
  lon: number
}

interface OsmElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  nodes?: number[]
  tags?: Record<string, string>
  geometry?: OsmGeometryPoint[]
  members?: { role: string; geometry?: OsmGeometryPoint[] }[]
}

interface Overrides {
  origin: { latitude: number; longitude: number }
  regionBox: Point[]
  kvarnholmenCrop: Point[]
  mainlandCorridor: Point[]
  spawn: Point
  maximumBuildingAreaSquareMetres: number
  squares: { name: string; ring: Point[] }[]
  landmarks: Record<string, { landmark: string; levels: number; footprintScale: number }>
  extraLand: Point[][]
  droppedWallAreas: Point[][]
  removedBand: Point[]
  southPod: Point[]
  southPodShift: Point
  blockInsetMetres: number
  houseSliceLengthMetres: number
  houseRowDepthMetres: number
  houseGapMetres: number
  minimumStandaloneAreaSquareMetres: number
  standaloneMinimumSizeMetres: number
  gravelZones: Point[][]
  harbourArea: Point[]
  extraBridges: { name: string; kind: string; widthMetres: number; points: Point[] }[]
  castleComplex: {
    sourceRegion: Point[]
    centre: Point
    shift: Point
    scale: number
    rotationDegrees: number
    moatWidthMetres: number
    removedBuildingIds: number[]
    removedWallWayIds: number[]
  }
}

const RAW_PATH = 'data/osm/kalmar-raw.json'
const OVERRIDES_PATH = 'data/kalmar-overrides.json'
const OUTPUT_PATH = 'src/kalmar/kalmar-world.json'
const METRES_PER_DEGREE_LATITUDE = 110540
const METRES_PER_DEGREE_LONGITUDE_AT_EQUATOR = 111320

const ROAD_WIDTHS_METRES: Record<string, number> = {
  secondary: 14,
  tertiary: 12,
  residential: 10,
  unclassified: 9,
  pedestrian: 9,
  living_street: 8,
  service: 5,
  footway: 3.5,
  cycleway: 3.5,
  path: 3,
  steps: 3,
}

const STREET_KINDS = ['secondary', 'tertiary', 'residential', 'unclassified', 'pedestrian', 'living_street']
const PATH_KINDS = ['footway', 'cycleway', 'path', 'steps']
const STREET_MINIMUM_WIDTH_METRES = 28
const KERB_WIDTH_METRES = 3.5
const PATH_RADIUS_METRES = 3.5
const PARK_EDGE_METRES = 3
const SHALLOW_OUTER_METRES = 34
const SHALLOW_INNER_METRES = 16
const QUAY_FOAM_METRES = 6
const BEACH_FOAM_NEAR_METRES = 17
const BEACH_FOAM_FAR_METRES = 24
const BEACH_FOAM_TOWN_CLEARANCE_METRES = 40
const HARBOUR_SMOOTHING_ITERATIONS = 3
const MAINLAND_REACH_METRES = 3000
const FAR_AWAY_METRES = 10000
const GATE_HALF_WIDTH_METRES = 14
const GATE_NEAR_MISS_METRES = 6
const MINIMUM_GATE_ROAD_METRES = 5
const BRIDGE_LANDING_GATE_METRES = 14
const COAST_SMOOTHING_ITERATIONS = 2
const SHAPE_SMOOTHING_ITERATIONS = 3
const BUFFER_CIRCLE_SEGMENTS = 8
const BUFFER_MINIMUM_SPACING_METRES = 6
const UNION_CHUNK_SIZE = 100
const UNION_RETRIES = 4
const MINIMUM_WALL_PIECE_METRES = 20
const BUILDING_GRASS_MARGIN_METRES = 4

const DEFAULT_LEVELS_BY_KIND: Record<string, [number, number]> = {
  house: [2, 3],
  apartments: [3, 5],
  civic: [3, 4],
  church: [4, 5],
  small: [1, 1],
}

const elements: OsmElement[] = JSON.parse(readFileSync(RAW_PATH, 'utf8')).elements
const overrides: Overrides = JSON.parse(readFileSync(OVERRIDES_PATH, 'utf8'))

function toLocalMetres(point: OsmGeometryPoint): Point {
  const longitudeScale = METRES_PER_DEGREE_LONGITUDE_AT_EQUATOR * Math.cos((overrides.origin.latitude * Math.PI) / 180)
  return [(point.lon - overrides.origin.longitude) * longitudeScale, (point.lat - overrides.origin.latitude) * METRES_PER_DEGREE_LATITUDE]
}

function isInsideBox(point: Point, box: Point[]) {
  const xs = box.map((corner) => corner[0])
  const ys = box.map((corner) => corner[1])
  return point[0] >= Math.min(...xs) && point[0] <= Math.max(...xs) && point[1] >= Math.min(...ys) && point[1] <= Math.max(...ys)
}

function relocated(point: Point): Point {
  if (!isInsideBox(point, overrides.southPod)) return point
  return [point[0] + overrides.southPodShift[0], point[1] + overrides.southPodShift[1]]
}

function isInsideCastleSource(point: Point) {
  return isPointInRing(point, overrides.castleComplex.sourceRegion)
}

function enlargedCastlePoint(point: Point): Point {
  const { centre, shift, scale, rotationDegrees } = overrides.castleComplex
  const rotated = rotatedPoint([(point[0] - centre[0]) * scale, (point[1] - centre[1]) * scale], (rotationDegrees * Math.PI) / 180)
  return [centre[0] + shift[0] + rotated[0], centre[1] + shift[1] + rotated[1]]
}

function relocatedWithCastle(point: Point): Point {
  const relocatedPoint = relocated(point)
  if (!isInsideCastleSource(relocatedPoint)) return relocatedPoint
  return enlargedCastlePoint(relocatedPoint)
}

function toWorldMetres(point: OsmGeometryPoint): Point {
  return relocatedWithCastle(toLocalMetres(point))
}

function rounded(point: Point): Point {
  return [Math.round(point[0] * 10) / 10, Math.round(point[1] * 10) / 10]
}

function smoothedLoop(points: Point[], iterations: number): Point[] {
  let loop = points
  for (let iteration = 0; iteration < iterations; iteration++) {
    const current = loop
    loop = current.flatMap((point, index) => {
      const next = current[(index + 1) % current.length]
      return [
        [point[0] * 0.75 + next[0] * 0.25, point[1] * 0.75 + next[1] * 0.25] as Point,
        [point[0] * 0.25 + next[0] * 0.75, point[1] * 0.25 + next[1] * 0.75] as Point,
      ]
    })
  }
  return loop
}

function openRing(ring: Point[]) {
  const first = ring[0]
  const last = ring[ring.length - 1]
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1)
  return ring
}

function roundedShape(ring: Point[]): Ring {
  return closedRing(smoothedLoop(openRing(ring), SHAPE_SMOOTHING_ITERATIONS))
}

function smoothedCoast(land: MultiPolygon): MultiPolygon {
  const smoothed = land.map((polygon) => polygon.map((ring) => closedRing(smoothedLoop(openRing(ring as Point[]), COAST_SMOOTHING_ITERATIONS))))
  return polygonClipping.union(smoothed)
}

function closedRing(points: Point[]): Ring {
  const first = points[0]
  const last = points[points.length - 1]
  if (first[0] === last[0] && first[1] === last[1]) return points
  return [...points, first]
}

function signedArea(ring: Point[]) {
  let total = 0
  for (let index = 0; index < ring.length - 1; index++) {
    total += ring[index][0] * ring[index + 1][1] - ring[index + 1][0] * ring[index][1]
  }
  return total / 2
}

function polygonArea(polygon: Polygon) {
  const [outer, ...holes] = polygon
  return Math.abs(signedArea(outer)) - holes.reduce((sum, hole) => sum + Math.abs(signedArea(hole)), 0)
}

function isPointInRing(point: Point, ring: Point[]) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [currentX, currentY] = ring[index]
    const [previousX, previousY] = ring[previous]
    const crossesHorizontal = currentY > point[1] !== previousY > point[1]
    if (!crossesHorizontal) continue
    const crossingX = ((previousX - currentX) * (point[1] - currentY)) / (previousY - currentY) + currentX
    if (point[0] < crossingX) inside = !inside
  }
  return inside
}

function isPointInMultiPolygon(point: Point, multiPolygon: MultiPolygon) {
  return multiPolygon.some(([outer, ...holes]) => isPointInRing(point, outer) && !holes.some((hole) => isPointInRing(point, hole)))
}

function centroid(ring: Point[]): Point {
  const points = ring.slice(0, -1)
  const sum = points.reduce((total, point) => [total[0] + point[0], total[1] + point[1]], [0, 0])
  return [sum[0] / points.length, sum[1] / points.length]
}

function ringFromGeometry(geometry: OsmGeometryPoint[]) {
  return closedRing(geometry.map(toWorldMetres))
}

function rawRingFromGeometry(geometry: OsmGeometryPoint[]) {
  return closedRing(geometry.map(toLocalMetres))
}

function isClosedWay(element: OsmElement) {
  if (!element.nodes || element.nodes.length < 4) return false
  return element.nodes[0] === element.nodes[element.nodes.length - 1]
}

function wayElements() {
  return elements.filter((element) => element.type === 'way' && element.geometry)
}

function mainlandRing(): Ring | null {
  const openCoastline = wayElements().find((element) => element.tags?.natural === 'coastline' && !isClosedWay(element))
  if (!openCoastline?.geometry) return null
  const coast = openCoastline.geometry.map(toLocalMetres)
  const start = coast[0]
  const end = coast[coast.length - 1]
  return closedRing([...coast, [-FAR_AWAY_METRES, end[1]], [-FAR_AWAY_METRES, start[1]]])
}

function mainlandPolygon(): MultiPolygon {
  const ring = mainlandRing()
  if (!ring) return []
  return polygonClipping.intersection([ring], [roundedShape(overrides.mainlandCorridor)])
}

function fullMainlandPolygon(): MultiPolygon {
  const ring = mainlandRing()
  if (!ring) return []
  const reach = MAINLAND_REACH_METRES
  const reachBox: Point[] = [
    [-reach, -reach],
    [reach, -reach],
    [reach, reach],
    [-reach, reach],
  ]
  return polygonClipping.intersection([ring], [closedRing(reachBox)])
}

function islandPolygons(): MultiPolygon {
  const closedCoastlines = wayElements().filter((element) => element.tags?.natural === 'coastline' && isClosedWay(element))
  const islands = closedCoastlines.map((element) => [rawRingFromGeometry(element.geometry!)] as Polygon)
  const largestIsland = islands.reduce((largest, island) => (polygonArea(island) > polygonArea(largest) ? island : largest))
  const kvarnholmen = polygonClipping.intersection(largestIsland, [roundedShape(overrides.kvarnholmenCrop)])
  const smallerIslands = islands.filter((island) => island !== largestIsland)
  const croppedSmallerIslands = smallerIslands.flatMap((island) => polygonClipping.intersection(island, [closedRing(overrides.regionBox)]))
  return [...kvarnholmen, ...croppedSmallerIslands]
}

function translatedMultiPolygon(multiPolygon: MultiPolygon, shift: Point): MultiPolygon {
  return multiPolygon.map((polygon) => polygon.map((ring) => ring.map((point) => [point[0] + shift[0], point[1] + shift[1]] as Point)))
}

function relocatedLand(rawLand: MultiPolygon, removedBand: Point[] = overrides.removedBand, southPod: Point[] = overrides.southPod) {
  const band: Polygon = [closedRing(removedBand)]
  const pod: Polygon = [closedRing(southPod)]
  const keptLand = polygonClipping.difference(rawLand, band, pod)
  const podLand = translatedMultiPolygon(polygonClipping.intersection(rawLand, pod), overrides.southPodShift)
  return polygonClipping.union(keptLand, podLand)
}

function reachingFarWest(box: Point[]): Point[] {
  const westernEdge = Math.min(...box.map((corner) => corner[0]))
  return box.map((corner): Point => (corner[0] === westernEdge ? [-FAR_AWAY_METRES, corner[1]] : corner))
}

function reachingFarSouth(box: Point[]): Point[] {
  const southernEdge = Math.min(...box.map((corner) => corner[1]))
  return box.map((corner): Point => (corner[1] === southernEdge ? [corner[0], -FAR_AWAY_METRES] : corner))
}

function relocatedMainland(): MultiPolygon {
  return relocatedLand(fullMainlandPolygon(), reachingFarWest(overrides.removedBand), reachingFarSouth(reachingFarWest(overrides.southPod)))
}

function buildingKind(tags: Record<string, string>) {
  if (tags.building === 'castle') return 'castle'
  if (tags.building === 'cathedral' || tags.building === 'church' || tags.amenity === 'place_of_worship') return 'church'
  if (['apartments', 'residential', 'hotel', 'dormitory'].includes(tags.building)) return 'apartments'
  if (['school', 'public', 'office', 'commercial', 'retail', 'university', 'civic', 'museum', 'government'].includes(tags.building)) return 'civic'
  if (['garage', 'garages', 'shed', 'kiosk', 'roof', 'storage_tank', 'hut'].includes(tags.building)) return 'small'
  return 'house'
}

function stableRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

function buildingLevels(tags: Record<string, string>, kind: string, id: number) {
  const taggedLevels = Number(tags['building:levels'])
  if (Number.isFinite(taggedLevels) && taggedLevels > 0) return Math.min(taggedLevels, 6)
  const [minimum, maximum] = DEFAULT_LEVELS_BY_KIND[kind] ?? [2, 3]
  return minimum + Math.floor(stableRandom(id) * (maximum - minimum + 1))
}

function insetRing(ring: Point[], distance: number): Point[] {
  const points = ring.slice(0, -1)
  const orientation = Math.sign(signedArea(ring))
  const inset = points.map((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length]
    const next = points[(index + 1) % points.length]
    const inwardNormal = (from: Point, to: Point): Point => {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
      return [(-(to[1] - from[1]) / length) * orientation, ((to[0] - from[0]) / length) * orientation]
    }
    const normalA = inwardNormal(previous, point)
    const normalB = inwardNormal(point, next)
    const bisector: Point = [normalA[0] + normalB[0], normalA[1] + normalB[1]]
    const bisectorLength = Math.hypot(bisector[0], bisector[1]) || 1
    const cosineHalfAngle = Math.max(0.35, (bisector[0] * normalA[0] + bisector[1] * normalA[1]) / bisectorLength)
    const scale = distance / cosineHalfAngle / bisectorLength
    return [point[0] + bisector[0] * scale, point[1] + bisector[1] * scale] as Point
  })
  return closedRing(inset)
}

function insetPolygon(polygon: Polygon, distance: number): Polygon | null {
  const [outer, ...holes] = polygon
  const area = Math.abs(signedArea(outer))
  if (area < 60) return polygon
  const shrunkenOuter = insetRing(outer, distance)
  const grownHoles = holes.map((hole) => insetRing(hole, distance))
  const cleaned = polygonClipping.union([shrunkenOuter, ...grownHoles])
  const largest = cleaned.reduce<Polygon | null>((best, candidate) => {
    if (!best) return candidate
    return polygonArea(candidate) > polygonArea(best) ? candidate : best
  }, null)
  if (!largest || polygonArea(largest) < area * 0.35) return polygon
  return largest
}

function buildingPolygons(element: OsmElement): MultiPolygon {
  if (element.type === 'way') return [[ringFromGeometry(element.geometry!)]]
  const ringsWithRole = (role: string) =>
    (element.members ?? [])
      .filter((member) => member.role === role && member.geometry && member.geometry.length > 3)
      .map((member) => ringFromGeometry(member.geometry!))
  const outers = ringsWithRole('outer')
  if (outers.length === 0) return []
  const unitedOuters = polygonClipping.union(...outers.map((ring) => [ring] as Polygon))
  const inners = ringsWithRole('inner')
  if (inners.length === 0) return unitedOuters
  return polygonClipping.difference(unitedOuters, ...inners.map((ring) => [ring] as Polygon))
}

function roundedPolygon(polygon: Polygon) {
  return polygon.map((ring) => ring.map((point) => rounded(point as Point)))
}

function scaledPolygon(polygon: Polygon, factor: number): Polygon {
  const centre = centroid(polygon[0] as Point[])
  return polygon.map((ring) => ring.map((point): Point => [centre[0] + (point[0] - centre[0]) * factor, centre[1] + (point[1] - centre[1]) * factor]))
}

function rotatedPoint(point: Point, angle: number): Point {
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  return [point[0] * cosine - point[1] * sine, point[0] * sine + point[1] * cosine]
}

function longestEdgeAngle(ring: Point[]) {
  let longestLength = 0
  let angle = 0
  for (let index = 0; index < ring.length - 1; index++) {
    const deltaX = ring[index + 1][0] - ring[index][0]
    const deltaY = ring[index + 1][1] - ring[index][1]
    const length = Math.hypot(deltaX, deltaY)
    if (length <= longestLength) continue
    longestLength = length
    angle = Math.atan2(deltaY, deltaX)
  }
  return angle
}

function houseRows(minimumY: number, maximumY: number): [number, number][] {
  const rowDepth = overrides.houseRowDepthMetres
  if (maximumY - minimumY < rowDepth * 2.5) return [[minimumY - 1, maximumY + 1]]
  return [
    [minimumY - 1, minimumY + rowDepth],
    [maximumY - rowDepth, maximumY + 1],
  ]
}

function houseStrips(block: Polygon): Polygon[] {
  const angle = longestEdgeAngle(block[0] as Point[])
  const aligned = (block[0] as Point[]).map((point) => rotatedPoint(point, -angle))
  const minimumX = Math.min(...aligned.map((point) => point[0]))
  const maximumX = Math.max(...aligned.map((point) => point[0]))
  const minimumY = Math.min(...aligned.map((point) => point[1]))
  const maximumY = Math.max(...aligned.map((point) => point[1]))
  const sliceCount = Math.max(1, Math.round((maximumX - minimumX) / overrides.houseSliceLengthMetres))
  const sliceLength = (maximumX - minimumX) / sliceCount
  const halfGap = overrides.houseGapMetres / 2

  return houseRows(minimumY, maximumY)
    .flatMap(([rowStart, rowEnd]) =>
      Array.from({ length: sliceCount }, (_, sliceIndex) => {
        const sliceStart = minimumX + sliceIndex * sliceLength + halfGap
        const sliceEnd = minimumX + (sliceIndex + 1) * sliceLength - halfGap
        const corners: Point[] = [
          [sliceStart, rowStart],
          [sliceEnd, rowStart],
          [sliceEnd, rowEnd],
          [sliceStart, rowEnd],
        ]
        const slice = closedRing(corners.map((corner) => rotatedPoint(corner, angle)))
        return polygonClipping.intersection(block, [slice])
      }).flat(),
    )
    .filter((house) => polygonArea(house) > 40)
}

function shrunkenBlock(block: Polygon): Polygon {
  const inset = insetPolygon(block, overrides.blockInsetMetres)
  if (inset && inset !== block) return inset
  return scaledPolygon(block, 0.6)
}

function cityBlocks(land: MultiPolygon) {
  const blockElements = wayElements().filter((element) => element.tags?.place === 'city_block' && isClosedWay(element))
  return blockElements.flatMap((element) => polygonClipping.intersection([ringFromGeometry(element.geometry!)], land).map((polygon) => ({ element, polygon })))
}

function collectBlockHouses(blocks: ReturnType<typeof cityBlocks>) {
  return blocks.flatMap(({ element, polygon }, blockIndex) =>
    houseStrips(shrunkenBlock(polygon)).map((house, houseIndex) => {
      const id = element.id * 100 + blockIndex * 10 + houseIndex
      return {
        id,
        polygon: roundedPolygon(house),
        kind: 'house',
        levels: 2 + Math.floor(stableRandom(id) * 3),
        ...(element.tags?.name ? { block: element.tags.name } : {}),
      }
    }),
  )
}

function boundingBox(polygon: Polygon) {
  const points = polygon[0] as Point[]
  return {
    minimumX: Math.min(...points.map((point) => point[0])),
    maximumX: Math.max(...points.map((point) => point[0])),
    minimumY: Math.min(...points.map((point) => point[1])),
    maximumY: Math.max(...points.map((point) => point[1])),
  }
}

function overlaps(first: Polygon, second: Polygon) {
  const a = boundingBox(first)
  const b = boundingBox(second)
  const boxesTouch = a.minimumX < b.maximumX && b.minimumX < a.maximumX && a.minimumY < b.maximumY && b.minimumY < a.maximumY
  if (!boxesTouch) return false
  return polygonClipping.intersection(first, second).length > 0
}

function standaloneFootprint(polygon: Polygon, landmarkScale: number | undefined) {
  if (landmarkScale) return scaledPolygon(polygon, landmarkScale)
  const size = Math.sqrt(polygonArea(polygon))
  return scaledPolygon(polygon, Math.max(1, overrides.standaloneMinimumSizeMetres / size))
}

function belongsToCastleComplex(element: OsmElement) {
  const geometry = element.geometry ?? element.members?.find((member) => member.geometry)?.geometry
  if (!geometry) return false
  return isInsideCastleSource(relocated(toLocalMetres(geometry[0])))
}

function collectStandaloneBuildings(landWithoutIslet: MultiPolygon, castleLand: MultiPolygon, blocks: ReturnType<typeof cityBlocks>) {
  const blockPolygons: MultiPolygon = blocks.map(({ polygon }) => polygon)
  const buildingElements = elements.filter((element) => element.tags?.building && (element.type === 'way' || element.type === 'relation'))
  const candidates = buildingElements.flatMap((element) => {
    const tags = element.tags!
    const landmarkOverride = tags.name ? overrides.landmarks[tags.name] : undefined
    if (overrides.castleComplex.removedBuildingIds.includes(element.id)) return []
    return buildingPolygons(element).flatMap((polygon) => {
      const area = polygonArea(polygon)
      const centre = centroid(polygon[0] as Point[])
      const land = belongsToCastleComplex(element) ? castleLand : landWithoutIslet
      if (!isPointInMultiPolygon(centre, land)) return []
      if (!landmarkOverride && isPointInMultiPolygon(centre, blockPolygons)) return []
      if (!landmarkOverride && area < overrides.minimumStandaloneAreaSquareMetres) return []
      if (!landmarkOverride && area > overrides.maximumBuildingAreaSquareMetres) return []
      const kind = buildingKind(tags)
      return [
        {
          id: element.id,
          polygon: standaloneFootprint(polygon, landmarkOverride?.footprintScale),
          kind,
          levels: landmarkOverride?.levels ?? Math.min(4, buildingLevels(tags, kind, element.id)),
          isLandmark: Boolean(landmarkOverride),
          area,
          ...(tags.name ? { name: tags.name } : {}),
          ...(landmarkOverride ? { landmark: landmarkOverride.landmark } : {}),
        },
      ]
    })
  })
  const byPriority = [...candidates].sort((first, second) => Number(second.isLandmark) - Number(first.isLandmark) || second.area - first.area)
  const accepted: typeof candidates = []
  for (const candidate of byPriority) {
    if (accepted.some((existing) => overlaps(existing.polygon, candidate.polygon))) continue
    accepted.push(candidate)
  }
  return accepted.map(({ isLandmark: _isLandmark, area: _area, polygon, ...building }) => ({ ...building, polygon: roundedPolygon(polygon) }))
}

function isSegmentOnLand(start: Point, end: Point, land: MultiPolygon) {
  const sampleFractions = [0.2, 0.4, 0.6, 0.8]
  return sampleFractions.every((fraction) => {
    const sample: Point = [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]
    return isPointInMultiPolygon(sample, land)
  })
}

function splitAlongLand(points: Point[], land: MultiPolygon, isBridge: boolean) {
  if (isBridge) return [points]
  const runs: Point[][] = []
  let currentRun: Point[] = []
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index]
    const end = points[index + 1]
    if (isSegmentOnLand(start, end, land)) {
      if (currentRun.length === 0) currentRun.push(start)
      currentRun.push(end)
      continue
    }
    if (currentRun.length > 1) runs.push(currentRun)
    currentRun = []
  }
  if (currentRun.length > 1) runs.push(currentRun)
  return runs
}

function isNearLand(point: Point, land: MultiPolygon, radius: number) {
  if (isPointInMultiPolygon(point, land)) return true
  const probeCount = 12
  for (let probe = 0; probe < probeCount; probe++) {
    const angle = (probe / probeCount) * Math.PI * 2
    const probePoint: Point = [point[0] + Math.cos(angle) * radius, point[1] + Math.sin(angle) * radius]
    if (isPointInMultiPolygon(probePoint, land)) return true
  }
  return false
}

function connectsLandAtBothEnds(points: Point[], land: MultiPolygon) {
  const bridgeLandingRadius = 15
  return isNearLand(points[0], land, bridgeLandingRadius) && isNearLand(points[points.length - 1], land, bridgeLandingRadius)
}

function splitAtRelocationSeam(rawPoints: Point[], points: Point[]) {
  const runs: Point[][] = [[points[0]]]
  for (let index = 1; index < points.length; index++) {
    const crossesSeam = isInsideBox(rawPoints[index - 1], overrides.southPod) !== isInsideBox(rawPoints[index], overrides.southPod)
    if (crossesSeam) runs.push([])
    runs[runs.length - 1].push(points[index])
  }
  return runs.filter((run) => run.length > 1)
}

function collectRoads(land: MultiPolygon, region: MultiPolygon) {
  const roadElements = wayElements().filter((element) => {
    const highway = element.tags?.highway
    if (!highway || !(highway in ROAD_WIDTHS_METRES)) return false
    return element.tags?.area !== 'yes'
  })
  return roadElements.flatMap((element) => {
    const tags = element.tags!
    const isBridge = Boolean(tags.bridge) && tags.bridge !== 'no'
    const isInCastleComplex = element.geometry!.map((point) => relocated(toLocalMetres(point))).some(isInsideCastleSource)
    if (isInCastleComplex) return []
    const points = element.geometry!.map(toWorldMetres)
    const isInsideRegion = points.some((point) => isPointInMultiPolygon(point, region))
    if (!isInsideRegion) return []
    if (isBridge && !connectsLandAtBothEnds(points, land)) return []
    const continuousRuns = splitAtRelocationSeam(element.geometry!.map(toLocalMetres), points)
    return continuousRuns
      .flatMap((run) => splitAlongLand(run, land, isBridge))
      .map((run) => ({
        points: run.map(rounded),
        widthMetres: ROAD_WIDTHS_METRES[tags.highway],
        kind: tags.highway,
        bridge: isBridge,
        ...(tags.name ? { name: tags.name } : {}),
      }))
  })
}

function collectAreas(land: MultiPolygon, isWanted: (tags: Record<string, string>) => boolean) {
  const areaElements = wayElements().filter((element) => element.tags && isWanted(element.tags) && isClosedWay(element))
  return areaElements.flatMap((element) => {
    const clipped = polygonClipping.intersection([ringFromGeometry(element.geometry!)], land)
    return clipped.map((polygon) => ({ polygon: roundedPolygon(polygon), ...(element.tags?.name ? { name: element.tags.name } : {}) }))
  })
}

function collectSquares(land: MultiPolygon) {
  const fromOsm = collectAreas(land, (tags) => tags.place === 'square' || (tags.highway === 'pedestrian' && tags.area === 'yes' && Boolean(tags.name)))
  const fromOverrides = overrides.squares.map((square) => ({ polygon: [closedRing(square.ring)], name: square.name }))
  return [...fromOsm, ...fromOverrides]
}

function polylineLengths(points: Point[]) {
  const cumulative = [0]
  for (let index = 1; index < points.length; index++) {
    cumulative.push(cumulative[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]))
  }
  return cumulative
}

function segmentCrossingFraction(start: Point, end: Point, otherStart: Point, otherEnd: Point) {
  const directionX = end[0] - start[0]
  const directionY = end[1] - start[1]
  const otherX = otherEnd[0] - otherStart[0]
  const otherY = otherEnd[1] - otherStart[1]
  const denominator = directionX * otherY - directionY * otherX
  if (Math.abs(denominator) < 1e-9) return null
  const offsetX = otherStart[0] - start[0]
  const offsetY = otherStart[1] - start[1]
  const fraction = (offsetX * otherY - offsetY * otherX) / denominator
  const otherFraction = (offsetX * directionY - offsetY * directionX) / denominator
  if (fraction < 0 || fraction > 1 || otherFraction < 0 || otherFraction > 1) return null
  return fraction
}

function nearestDistanceAlong(points: Point[], cumulative: number[], target: Point) {
  let best = { gap: Infinity, along: 0 }
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index]
    const deltaX = points[index + 1][0] - start[0]
    const deltaY = points[index + 1][1] - start[1]
    const lengthSquared = deltaX * deltaX + deltaY * deltaY || 1
    const fraction = Math.min(1, Math.max(0, ((target[0] - start[0]) * deltaX + (target[1] - start[1]) * deltaY) / lengthSquared))
    const gap = Math.hypot(start[0] + deltaX * fraction - target[0], start[1] + deltaY * fraction - target[1])
    if (gap < best.gap) best = { gap, along: cumulative[index] + Math.sqrt(lengthSquared) * fraction }
  }
  return best
}

function gateDistancesAlong(wall: Point[], cumulative: number[], roads: { points: Point[]; kind: string; bridge?: boolean }[]) {
  const distances: number[] = []
  const throughRoads = roads.filter((road) => polylineLengths(road.points).at(-1)! >= MINIMUM_GATE_ROAD_METRES)
  for (const road of throughRoads) {
    for (let roadIndex = 0; roadIndex < road.points.length - 1; roadIndex++) {
      for (let wallIndex = 0; wallIndex < wall.length - 1; wallIndex++) {
        const fraction = segmentCrossingFraction(wall[wallIndex], wall[wallIndex + 1], road.points[roadIndex], road.points[roadIndex + 1])
        if (fraction === null) continue
        distances.push(cumulative[wallIndex] + (cumulative[wallIndex + 1] - cumulative[wallIndex]) * fraction)
      }
    }
    if (!STREET_KINDS.includes(road.kind) && !road.bridge) continue
    const nearMissMetres = road.bridge ? BRIDGE_LANDING_GATE_METRES : GATE_NEAR_MISS_METRES
    for (const endpoint of [road.points[0], road.points[road.points.length - 1]]) {
      const nearest = nearestDistanceAlong(wall, cumulative, endpoint)
      if (nearest.gap < nearMissMetres) distances.push(nearest.along)
    }
  }
  return distances
}

function mergedGaps(distances: number[]) {
  const gaps: [number, number][] = []
  for (const distance of [...distances].sort((first, second) => first - second)) {
    const gap: [number, number] = [distance - GATE_HALF_WIDTH_METRES, distance + GATE_HALF_WIDTH_METRES]
    const previous = gaps[gaps.length - 1]
    if (previous && gap[0] <= previous[1]) previous[1] = gap[1]
    else gaps.push(gap)
  }
  return gaps
}

function pointAtDistance(points: Point[], cumulative: number[], distance: number): Point {
  const segmentIndex = Math.max(0, cumulative.findIndex((value) => value >= distance) - 1)
  const length = cumulative[segmentIndex + 1] - cumulative[segmentIndex] || 1
  const fraction = (distance - cumulative[segmentIndex]) / length
  const start = points[segmentIndex]
  const end = points[segmentIndex + 1]
  return [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]
}

function polylineBetween(points: Point[], cumulative: number[], from: number, to: number): Point[] {
  const interior = points.filter((_, index) => cumulative[index] > from && cumulative[index] < to)
  return [pointAtDistance(points, cumulative, from), ...interior, pointAtDistance(points, cumulative, to)]
}

function wallPiecesWithGates(wall: Point[], roads: { points: Point[]; kind: string; bridge?: boolean }[]) {
  const cumulative = polylineLengths(wall)
  const totalLength = cumulative[cumulative.length - 1]
  const gaps = mergedGaps(gateDistancesAlong(wall, cumulative, roads))
  const pieceBounds: [number, number][] = []
  let pieceStart = 0
  for (const [gapStart, gapEnd] of gaps) {
    if (gapStart > pieceStart) pieceBounds.push([pieceStart, Math.min(gapStart, totalLength)])
    pieceStart = Math.max(pieceStart, gapEnd)
  }
  if (pieceStart < totalLength) pieceBounds.push([pieceStart, totalLength])
  return pieceBounds.filter(([from, to]) => to - from > MINIMUM_WALL_PIECE_METRES).map(([from, to]) => polylineBetween(wall, cumulative, from, to).map(rounded))
}

function collectWalls(land: MultiPolygon, roads: { points: Point[]; kind: string; bridge?: boolean }[]) {
  const wallElements = wayElements().filter(
    (element) => element.tags?.barrier === 'city_wall' && !overrides.castleComplex.removedWallWayIds.includes(element.id),
  )
  const wallRuns = wallElements.flatMap((element) => splitAlongLand(element.geometry!.map(toWorldMetres), land, false))
  const pieces = wallRuns.flatMap((run) => wallPiecesWithGates(run, roads))
  return pieces.filter((piece) => !overrides.droppedWallAreas.some((area) => piece.every((point) => isInsideBox(point, area))))
}

function collectTrees(landWithoutIslet: MultiPolygon) {
  const treeNodes = elements.filter((element) => element.type === 'node' && element.tags?.natural === 'tree')
  const treeSources = treeNodes.map((node) => relocated(toLocalMetres({ lat: node.lat!, lon: node.lon! })))
  return treeSources.filter((point) => !isInsideCastleSource(point) && isPointInMultiPolygon(point, landWithoutIslet)).map(rounded)
}

function collectPlaces(land: MultiPolygon, buildings: ReturnType<typeof collectBuildings>, squares: ReturnType<typeof collectSquares>) {
  const namedBuildings = buildings
    .filter((building) => building.name)
    .map((building) => ({
      name: building.name!,
      kind: building.landmark ?? building.kind,
      position: rounded(centroid(building.polygon[0] as Point[])),
    }))
  const namedSquares = squares
    .filter((square) => square.name)
    .map((square) => ({ name: square.name!, kind: 'square', position: rounded(centroid(square.polygon[0] as Point[])) }))
  const pointsOfInterest = elements
    .filter((element) => element.type === 'node' && element.tags?.name && (element.tags.tourism || element.tags.historic))
    .map((node) => ({
      name: node.tags!.name,
      kind: node.tags!.historic ?? node.tags!.tourism,
      position: rounded(toWorldMetres({ lat: node.lat!, lon: node.lon! })),
    }))
    .filter((place) => isPointInMultiPolygon(place.position, land))
  return [...namedBuildings, ...namedSquares, ...pointsOfInterest]
}

function circlePolygon(centre: Point, radius: number): Polygon {
  const corners = Array.from({ length: BUFFER_CIRCLE_SEGMENTS }, (_, step): Point => {
    const angle = (step / BUFFER_CIRCLE_SEGMENTS) * Math.PI * 2
    return [centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius]
  })
  return [closedRing(corners)]
}

function segmentPolygon(start: Point, end: Point, radius: number): Polygon {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1
  const normalX = (-(end[1] - start[1]) / length) * radius
  const normalY = ((end[0] - start[0]) / length) * radius
  return [
    closedRing([
      [start[0] + normalX, start[1] + normalY],
      [end[0] + normalX, end[1] + normalY],
      [end[0] - normalX, end[1] - normalY],
      [start[0] - normalX, start[1] - normalY],
    ]),
  ]
}

function jitteredPolygon(polygon: Polygon, attempt: number): Polygon {
  const offsetX = Math.sin(attempt * 12.9898) * 0.37
  const offsetY = Math.cos(attempt * 78.233) * 0.37
  return polygon.map((ring) => ring.map((point) => [point[0] + offsetX, point[1] + offsetY] as Point))
}

function unionRetryingWithJitter(merged: MultiPolygon, polygon: Polygon): MultiPolygon {
  for (let attempt = 0; attempt < UNION_RETRIES; attempt++) {
    try {
      return polygonClipping.union(merged, attempt === 0 ? polygon : jitteredPolygon(polygon, attempt))
    } catch {
      continue
    }
  }
  return merged
}

function unionChunk(merged: MultiPolygon, chunk: Polygon[]): MultiPolygon {
  try {
    return polygonClipping.union(merged, ...chunk)
  } catch {
    return chunk.reduce(unionRetryingWithJitter, merged)
  }
}

function unionAll(polygons: Polygon[]): MultiPolygon {
  let merged: MultiPolygon = []
  for (let chunkStart = 0; chunkStart < polygons.length; chunkStart += UNION_CHUNK_SIZE) {
    merged = unionChunk(merged, polygons.slice(chunkStart, chunkStart + UNION_CHUNK_SIZE))
  }
  return merged
}

function spacedPoints(points: Point[]) {
  const kept = [points[0]]
  for (const point of points.slice(1)) {
    const last = kept[kept.length - 1]
    if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= BUFFER_MINIMUM_SPACING_METRES) kept.push(point)
  }
  if (kept.length === 1) return [points[0], points[points.length - 1]]
  return kept
}

function snappedPolygon(polygon: Polygon): Polygon {
  return polygon.map((ring) => ring.map((point) => [Math.round(point[0] * 4) / 4, Math.round(point[1] * 4) / 4] as Point))
}

function bufferedLinePolygons(points: Point[], radius: number): Polygon[] {
  return rawBufferedLinePolygons(points, radius).map(snappedPolygon)
}

function rawBufferedLinePolygons(points: Point[], radius: number): Polygon[] {
  const spaced = spacedPoints(points)
  const capsules = spaced.slice(0, -1).map((start, index) => segmentPolygon(start, spaced[index + 1], radius))
  return [...capsules, ...spaced.map((point) => circlePolygon(point, radius))]
}

function bufferedLines(lines: Point[][], radius: number) {
  return unionAll(lines.flatMap((line) => bufferedLinePolygons(line, radius)))
}

function bufferedAreas(areas: MultiPolygon, radius: number): MultiPolygon {
  const outlines = areas.flatMap((polygon) => polygon.map((ring) => ring as Point[]))
  return polygonClipping.union(areas, bufferedLines(outlines, radius))
}

function streetWidthMetres(kind: string) {
  return Math.max(ROAD_WIDTHS_METRES[kind], STREET_MINIMUM_WIDTH_METRES)
}

function buildPaving(
  land: MultiPolygon,
  roads: ReturnType<typeof collectRoads>,
  squares: ReturnType<typeof collectSquares>,
  parks: ReturnType<typeof collectAreas>,
  buildings: { polygon: Polygon }[],
) {
  const streetRoads = roads.filter((road) => !road.bridge && STREET_KINDS.includes(road.kind))
  const squareAreas: MultiPolygon = squares.map((square) => square.polygon)
  const parkAreas: MultiPolygon = parks.map((park) => park.polygon)
  const streetLanes = unionAll(streetRoads.flatMap((road) => bufferedLinePolygons(road.points, streetWidthMetres(road.kind) / 2)))
  const streetKerbs = unionAll(streetRoads.flatMap((road) => bufferedLinePolygons(road.points, streetWidthMetres(road.kind) / 2 + KERB_WIDTH_METRES)))
  const gravelZones: MultiPolygon = overrides.gravelZones.map((ring) => [closedRing(ring)])
  const gravelAreas = polygonClipping.union(parkAreas, gravelZones)
  const pathLines = roads.filter((road) => !road.bridge && PATH_KINDS.includes(road.kind)).map((road) => road.points)
  const kerbs = polygonClipping.intersection(polygonClipping.union(streetKerbs, bufferedAreas(squareAreas, KERB_WIDTH_METRES)), land)
  const gravel = polygonClipping.intersection(bufferedLines(pathLines, PATH_RADIUS_METRES), gravelAreas, land)
  const buildingAreas: MultiPolygon = buildings.map((building) => building.polygon as Polygon)
  const grassBlockers = polygonClipping.union(kerbs, gravel, bufferedAreas(buildingAreas, BUILDING_GRASS_MARGIN_METRES))
  return {
    streets: polygonClipping.intersection(polygonClipping.difference(streetLanes, squareAreas), land),
    kerbs,
    gravel,
    grassAreas: polygonClipping.difference(polygonClipping.intersection(parkAreas, land), grassBlockers),
    parkEdges: polygonClipping.intersection(bufferedAreas(parkAreas, PARK_EDGE_METRES), land),
  }
}

function waterOutlines(water: MultiPolygon) {
  return water.flatMap((polygon) => polygon.map((ring) => ring as Point[]))
}

function buildShallowWater(townLand: MultiPolygon, water: MultiPolygon) {
  const outlines = waterOutlines(water)
  const onWater = (area: MultiPolygon) => polygonClipping.intersection(area, water)
  const quayFoam = onWater(bufferedLines(outlines, QUAY_FOAM_METRES))
  const nearTown = bufferedAreas(townLand, BEACH_FOAM_TOWN_CLEARANCE_METRES)
  const beachRing = polygonClipping.difference(bufferedLines(outlines, BEACH_FOAM_FAR_METRES), bufferedLines(outlines, BEACH_FOAM_NEAR_METRES), nearTown)
  return {
    outer: onWater(bufferedLines(outlines, SHALLOW_OUTER_METRES)),
    inner: onWater(bufferedLines(outlines, SHALLOW_INNER_METRES)),
    foam: polygonClipping.union(polygonClipping.intersection(quayFoam, bufferedAreas(townLand, QUAY_FOAM_METRES)), onWater(beachRing)),
  }
}

function extraBridgeRoads() {
  return overrides.extraBridges.map((bridge) => ({
    points: bridge.points,
    widthMetres: bridge.widthMetres,
    kind: bridge.kind,
    bridge: true,
    name: bridge.name,
  }))
}

const ROAD_CLEARANCE_KINDS = ['secondary', 'tertiary', 'residential', 'unclassified', 'pedestrian', 'living_street']

function roadCorridor(start: Point, end: Point, halfWidth: number): Polygon {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1
  const normal: Point = [(-(end[1] - start[1]) / length) * halfWidth, ((end[0] - start[0]) / length) * halfWidth]
  return [
    closedRing([
      [start[0] + normal[0], start[1] + normal[1]],
      [end[0] + normal[0], end[1] + normal[1]],
      [end[0] - normal[0], end[1] - normal[1]],
      [start[0] - normal[0], start[1] - normal[1]],
    ]),
  ]
}

function roadCorridors(roads: ReturnType<typeof collectRoads>) {
  const blockingRoads = roads.filter((road) => road.bridge || ROAD_CLEARANCE_KINDS.includes(road.kind))
  return blockingRoads.flatMap((road) => {
    const halfWidth = Math.max(road.widthMetres, 8) / 2 + 2
    return road.points.slice(0, -1).map((start, index) => roadCorridor(start as Point, road.points[index + 1] as Point, halfWidth))
  })
}

function withoutRoadBlockingBuildings<Building extends { polygon: Polygon; landmark?: string }>(buildings: Building[], roads: ReturnType<typeof collectRoads>) {
  const corridors = roadCorridors(roads)
  return buildings.filter((building) => {
    if (building.landmark) return true
    return !corridors.some((corridor) => overlaps(building.polygon, corridor))
  })
}

function castleIslet(): MultiPolygon {
  return [[roundedShape(overrides.castleComplex.sourceRegion.map(enlargedCastlePoint))]]
}

function withoutCastleMoat(land: MultiPolygon): MultiPolygon {
  return polygonClipping.difference(land, bufferedAreas(castleIslet(), overrides.castleComplex.moatWidthMetres))
}

function buildWorld() {
  const region: MultiPolygon = [[closedRing(overrides.regionBox)]]
  const extraLand: MultiPolygon = overrides.extraLand.map((ring) => [roundedShape(ring)])
  const townLand = polygonClipping.union(relocatedLand(polygonClipping.union(islandPolygons(), mainlandPolygon())), extraLand)
  const landWithoutIslet = smoothedCoast(withoutCastleMoat(townLand))
  const land = smoothedCoast(polygonClipping.union(withoutCastleMoat(townLand), castleIslet()))
  const allLand = polygonClipping.union(land, smoothedCoast(relocatedMainland()))
  const harbour = roundedShape(overrides.harbourArea)
  const water = polygonClipping.difference([harbour], allLand)
  const blocks = cityBlocks(landWithoutIslet)
  const roads = [...collectRoads(landWithoutIslet, region), ...extraBridgeRoads()]
  const buildings = [...collectBlockHouses(blocks), ...withoutRoadBlockingBuildings(collectStandaloneBuildings(landWithoutIslet, land, blocks), roads)]
  const squares = collectSquares(landWithoutIslet)
  const parks = collectAreas(landWithoutIslet, (tags) => ['park', 'garden'].includes(tags.leisure) || ['grass', 'village_green'].includes(tags.landuse))
  const paving = buildPaving(land, roads, squares, parks, buildings)
  const shallowWater = buildShallowWater(land, water)
  return {
    attribution: '© OpenStreetMap contributors (ODbL)',
    snapshot: JSON.parse(readFileSync(RAW_PATH, 'utf8')).osm3s.timestamp_osm_base,
    spawn: overrides.spawn,
    land: land.map(roundedPolygon),
    water: water.map(roundedPolygon),
    harbour: roundedPolygon([harbour]),
    buildings,
    roads,
    squares,
    parks,
    walls: collectWalls(land, roads),
    trees: collectTrees(landWithoutIslet),
    places: collectPlaces(landWithoutIslet, buildings, squares),
    streets: paving.streets.map(roundedPolygon),
    kerbs: paving.kerbs.map(roundedPolygon),
    gravel: paving.gravel.map(roundedPolygon),
    grassAreas: paving.grassAreas.map(roundedPolygon),
    parkEdges: paving.parkEdges.map(roundedPolygon),
    shallowWater: {
      outer: shallowWater.outer.map(roundedPolygon),
      inner: shallowWater.inner.map(roundedPolygon),
      foam: shallowWater.foam.map(roundedPolygon),
    },
  }
}

const world = buildWorld()
writeFileSync(OUTPUT_PATH, JSON.stringify(world))
console.log(
  `wrote ${OUTPUT_PATH}: ${world.land.length} land polygons, ${world.buildings.length} buildings, ${world.roads.length} roads, ` +
    `${world.squares.length} squares, ${world.parks.length} parks, ${world.walls.length} walls, ${world.trees.length} trees, ${world.places.length} places`,
)
