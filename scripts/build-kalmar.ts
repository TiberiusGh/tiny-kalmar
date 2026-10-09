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
  buildingInsetMetres: number
  maximumBuildingAreaSquareMetres: number
  squares: { name: string; ring: Point[] }[]
  landmarks: Record<string, { landmark: string; levels: number }>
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
  return [
    (point.lon - overrides.origin.longitude) * longitudeScale,
    (point.lat - overrides.origin.latitude) * METRES_PER_DEGREE_LATITUDE,
  ]
}

function rounded(point: Point): Point {
  return [Math.round(point[0] * 10) / 10, Math.round(point[1] * 10) / 10]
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
  return closedRing(geometry.map(toLocalMetres))
}

function isClosedWay(element: OsmElement) {
  if (!element.nodes || element.nodes.length < 4) return false
  return element.nodes[0] === element.nodes[element.nodes.length - 1]
}

function wayElements() {
  return elements.filter((element) => element.type === 'way' && element.geometry)
}

function mainlandPolygon(): MultiPolygon {
  const openCoastline = wayElements().find((element) => element.tags?.natural === 'coastline' && !isClosedWay(element))
  if (!openCoastline?.geometry) return []
  const coast = openCoastline.geometry.map(toLocalMetres)
  const start = coast[0]
  const end = coast[coast.length - 1]
  const farWest = -10000
  const ring = closedRing([...coast, [farWest, end[1]], [farWest, start[1]]])
  return polygonClipping.intersection([ring], [closedRing(overrides.mainlandCorridor)])
}

function islandPolygons(): MultiPolygon {
  const closedCoastlines = wayElements().filter((element) => element.tags?.natural === 'coastline' && isClosedWay(element))
  const islands = closedCoastlines.map((element) => [ringFromGeometry(element.geometry!)] as Polygon)
  const largestIsland = islands.reduce((largest, island) => (polygonArea(island) > polygonArea(largest) ? island : largest))
  const kvarnholmen = polygonClipping.intersection(largestIsland, [closedRing(overrides.kvarnholmenCrop)])
  const smallerIslands = islands.filter((island) => island !== largestIsland)
  const croppedSmallerIslands = smallerIslands.flatMap((island) => polygonClipping.intersection(island, [closedRing(overrides.regionBox)]))
  return [...kvarnholmen, ...croppedSmallerIslands]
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
    (element.members ?? []).filter((member) => member.role === role && member.geometry && member.geometry.length > 3).map((member) => ringFromGeometry(member.geometry!))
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

function collectBuildings(land: MultiPolygon) {
  const buildingElements = elements.filter((element) => element.tags?.building && (element.type === 'way' || element.type === 'relation'))
  return buildingElements.flatMap((element) => {
    const tags = element.tags!
    const landmarkOverride = tags.name ? overrides.landmarks[tags.name] : undefined
    const kind = buildingKind(tags)
    return buildingPolygons(element).flatMap((polygon) => {
      const area = polygonArea(polygon)
      if (!isPointInMultiPolygon(centroid(polygon[0] as Point[]), land)) return []
      if (!landmarkOverride && area > overrides.maximumBuildingAreaSquareMetres) return []
      const shaped = landmarkOverride ? polygon : insetPolygon(polygon, overrides.buildingInsetMetres)
      if (!shaped) return []
      return [
        {
          id: element.id,
          polygon: roundedPolygon(shaped),
          kind,
          levels: landmarkOverride?.levels ?? buildingLevels(tags, kind, element.id),
          ...(tags.name ? { name: tags.name } : {}),
          ...(landmarkOverride ? { landmark: landmarkOverride.landmark } : {}),
        },
      ]
    })
  })
}

function splitAlongLand(points: Point[], land: MultiPolygon, isBridge: boolean) {
  if (isBridge) return [points]
  const runs: Point[][] = []
  let currentRun: Point[] = []
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index]
    const end = points[index + 1]
    const middle: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
    if (isPointInMultiPolygon(middle, land)) {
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

function collectRoads(land: MultiPolygon, region: MultiPolygon) {
  const roadElements = wayElements().filter((element) => {
    const highway = element.tags?.highway
    if (!highway || !(highway in ROAD_WIDTHS_METRES)) return false
    return element.tags?.area !== 'yes'
  })
  return roadElements.flatMap((element) => {
    const tags = element.tags!
    const isBridge = Boolean(tags.bridge) && tags.bridge !== 'no'
    const points = element.geometry!.map(toLocalMetres)
    const isInsideRegion = points.some((point) => isPointInMultiPolygon(point, region))
    if (!isInsideRegion) return []
    if (isBridge && !connectsLandAtBothEnds(points, land)) return []
    return splitAlongLand(points, land, isBridge).map((run) => ({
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

function collectWalls(land: MultiPolygon) {
  const wallElements = wayElements().filter((element) => element.tags?.barrier === 'city_wall')
  return wallElements.flatMap((element) => splitAlongLand(element.geometry!.map(toLocalMetres), land, false).map((run) => run.map(rounded)))
}

function collectTrees(land: MultiPolygon) {
  const treeNodes = elements.filter((element) => element.type === 'node' && element.tags?.natural === 'tree')
  return treeNodes.map((node) => toLocalMetres({ lat: node.lat!, lon: node.lon! })).filter((point) => isPointInMultiPolygon(point, land)).map(rounded)
}

function collectPlaces(land: MultiPolygon, buildings: ReturnType<typeof collectBuildings>, squares: ReturnType<typeof collectSquares>) {
  const namedBuildings = buildings.filter((building) => building.name).map((building) => ({
    name: building.name!,
    kind: building.landmark ?? building.kind,
    position: rounded(centroid(building.polygon[0] as Point[])),
  }))
  const namedSquares = squares.filter((square) => square.name).map((square) => ({ name: square.name!, kind: 'square', position: rounded(centroid(square.polygon[0] as Point[])) }))
  const pointsOfInterest = elements
    .filter((element) => element.type === 'node' && element.tags?.name && (element.tags.tourism || element.tags.historic))
    .map((node) => ({ name: node.tags!.name, kind: node.tags!.historic ?? node.tags!.tourism, position: rounded(toLocalMetres({ lat: node.lat!, lon: node.lon! })) }))
    .filter((place) => isPointInMultiPolygon(place.position, land))
  return [...namedBuildings, ...namedSquares, ...pointsOfInterest]
}

function buildWorld() {
  const region: MultiPolygon = [[closedRing(overrides.regionBox)]]
  const land = polygonClipping.union(islandPolygons(), mainlandPolygon())
  const buildings = collectBuildings(land)
  const squares = collectSquares(land)
  return {
    attribution: '© OpenStreetMap contributors (ODbL)',
    snapshot: JSON.parse(readFileSync(RAW_PATH, 'utf8')).osm3s.timestamp_osm_base,
    spawn: overrides.spawn,
    land: land.map(roundedPolygon),
    buildings,
    roads: collectRoads(land, region),
    squares,
    parks: collectAreas(land, (tags) => ['park', 'garden'].includes(tags.leisure) || ['grass', 'village_green'].includes(tags.landuse)),
    walls: collectWalls(land),
    trees: collectTrees(land),
    places: collectPlaces(land, buildings, squares),
  }
}

const world = buildWorld()
writeFileSync(OUTPUT_PATH, JSON.stringify(world))
console.log(
  `wrote ${OUTPUT_PATH}: ${world.land.length} land polygons, ${world.buildings.length} buildings, ${world.roads.length} roads, ` +
    `${world.squares.length} squares, ${world.parks.length} parks, ${world.walls.length} walls, ${world.trees.length} trees, ${world.places.length} places`,
)
