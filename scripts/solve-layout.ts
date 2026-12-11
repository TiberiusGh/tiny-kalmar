import { MathUtils, Vector3 } from 'three'

const PLANET_RADIUS = 23.6
const TARGET_GAP = 0.8
const ISLAND_LONGITUDE = 180
const ISLAND_CENTRE_LATITUDE = -20
const ISLAND_STRAIGHT_HALF_LENGTH = 19
const STRAIT_CENTRE_OFFSET = 9.5
const STRAIT_HALF_WIDTH = 3
const BEACH_WIDTH = 1.5
const ISLAND_CLEARANCE = STRAIT_CENTRE_OFFSET + STRAIT_HALF_WIDTH + BEACH_WIDTH
const ITERATIONS = 12000
const PATH_MAXIMUM_GAP = 5
const BADET_WATER_OVERLAP = 6
const LINK_GAP = 2
const LINKS = new Set([
  'gamlaStan|ovreStaden',
  'gamlaStan|slottet',
  'gamlaStan|kattrumpan',
  'gamlaStan|university',
  'ovreStaden|slottet',
  'ovreStaden|varvsholmen',
  'ovreStaden|malmen',
  'slottet|kattrumpan',
  'slottet|arena',
  'kattrumpan|station',
  'kattrumpan|university',
  'station|university',
  'station|ango',
  'varvsholmen|manor',
  'manor|malmen',
  'manor|sjofartsmuseum',
  'malmen|arena',
  'arena|stenso',
  'stenso|ango',
  'ango|badet',
  'sjofartsmuseum|badet',
  'borgholm|farjestaden',
  'farjestaden|alvaret',
  'alvaret|eketorp',
  'hospital|arena',
  'hospital|sjofartsmuseum',
  'varvsholmen|olandsbron',
  'manor|olandsbron',
])

const STARTING_POSITIONS: Record<string, { latitude: number; longitude: number }> = {
  gamlaStan: { latitude: 90, longitude: 0 },
  ovreStaden: { latitude: 33.9, longitude: 64.6 },
  slottet: { latitude: 26.9, longitude: 346.9 },
  kattrumpan: { latitude: 2.3, longitude: 291.4 },
  station: { latitude: -16.6, longitude: 242.8 },
  university: { latitude: 32.3, longitude: 246.9 },
  varvsholmen: { latitude: 40.2, longitude: 122.3 },
  manor: { latitude: 1.7, longitude: 119.1 },
  malmen: { latitude: -9.2, longitude: 79.6 },
  arena: { latitude: -10.1, longitude: 33.5 },
  stenso: { latitude: -47.3, longitude: 3.1 },
  ango: { latitude: -44, longitude: 282.6 },
  sjofartsmuseum: { latitude: -35.2, longitude: 112.3 },
  hospital: { latitude: -49.6, longitude: 66.3 },
  badet: { latitude: -77.9, longitude: 315.1 },
}

interface PocketSpec {
  id: string
  radius: number
  fixed?: { latitude: number; longitude: number }
  ignoresIsland?: boolean
}

const mainland: PocketSpec[] = [
  { id: 'gamlaStan', radius: 13 },
  { id: 'ovreStaden', radius: 10 },
  { id: 'slottet', radius: 13 },
  { id: 'kattrumpan', radius: 11 },
  { id: 'station', radius: 10 },
  { id: 'university', radius: 10 },
  { id: 'varvsholmen', radius: 6.5 },
  { id: 'manor', radius: 9 },
  { id: 'malmen', radius: 7 },
  { id: 'arena', radius: 11 },
  { id: 'stenso', radius: 6.5 },
  { id: 'ango', radius: 7.5 },
  { id: 'sjofartsmuseum', radius: 6 },
  { id: 'badet', radius: 7 },
  { id: 'hospital', radius: 8.5 },
]

const islandStops: { id: string; radius: number; along: number }[] = [
  { id: 'borgholm', radius: 5.5, along: 19 },
  { id: 'farjestaden', radius: 6, along: 6.3 },
  { id: 'alvaret', radius: 5.5, along: -6.5 },
  { id: 'eketorp', radius: 5, along: -19 },
]

function isLinked(first: string, second: string) {
  return LINKS.has(first + '|' + second) || LINKS.has(second + '|' + first)
}

function direction(latitude: number, longitude: number) {
  const latitudeRadians = MathUtils.degToRad(latitude)
  const longitudeRadians = MathUtils.degToRad(longitude)
  return new Vector3(Math.cos(latitudeRadians) * Math.sin(longitudeRadians), Math.sin(latitudeRadians), Math.cos(latitudeRadians) * Math.cos(longitudeRadians))
}

function latitudeLongitude(vector: Vector3) {
  const unit = vector.clone().normalize()
  const latitude = MathUtils.radToDeg(Math.asin(MathUtils.clamp(unit.y, -1, 1)))
  const longitude = (MathUtils.radToDeg(Math.atan2(unit.x, unit.z)) + 360) % 360
  return { latitude: Number(latitude.toFixed(1)), longitude: Number(longitude.toFixed(1)) }
}

function surfaceDistance(first: Vector3, second: Vector3) {
  return Math.acos(MathUtils.clamp(first.dot(second), -1, 1)) * PLANET_RADIUS
}

function islandAxisPoint(along: number) {
  return direction(ISLAND_CENTRE_LATITUDE + MathUtils.radToDeg(along / PLANET_RADIUS), ISLAND_LONGITUDE)
}

function distanceToIslandAxis(point: Vector3) {
  let nearest = Infinity
  for (let along = -ISLAND_STRAIGHT_HALF_LENGTH; along <= ISLAND_STRAIGHT_HALF_LENGTH; along += 0.5)
    nearest = Math.min(nearest, surfaceDistance(point, islandAxisPoint(along)))
  return nearest
}

function tangentPush(point: Vector3, away: Vector3, amount: number) {
  const tangent = point.clone().sub(away.clone().multiplyScalar(point.dot(away)))
  if (tangent.lengthSq() < 1e-9) tangent.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
  return point.addScaledVector(tangent.normalize(), amount / PLANET_RADIUS).normalize()
}

function seededStart(index: number) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  const height = 0.55 - (index / mainland.length) * 1.4
  const ring = Math.sqrt(1 - height * height)
  return new Vector3(Math.cos(golden * index * 3) * ring, height, Math.sin(golden * index * 3) * ring - 0.4).normalize()
}

function ringLocalDirection(east: number, north: number) {
  const up = direction(ISLAND_CENTRE_LATITUDE, ISLAND_LONGITUDE)
  const eastAxis = new Vector3(Math.cos(MathUtils.degToRad(ISLAND_LONGITUDE)), 0, -Math.sin(MathUtils.degToRad(ISLAND_LONGITUDE)))
  const northAxis = new Vector3().crossVectors(up, eastAxis)
  const distance = Math.hypot(east, north)
  const polarAngle = distance / PLANET_RADIUS
  const horizontal = distance < 1e-9 ? 0 : Math.sin(polarAngle) / distance
  return up
    .multiplyScalar(Math.cos(polarAngle))
    .addScaledVector(eastAxis, east * horizontal)
    .addScaledVector(northAxis, north * horizontal)
    .normalize()
}

const farjestadenAlong = islandStops.find((stop) => stop.id === 'farjestaden')!.along
function startingDirection(id: string, index: number) {
  const start = STARTING_POSITIONS[id]
  if (!start) return seededStart(index)
  return direction(start.latitude, start.longitude)
}

const islandPockets = [
  ...islandStops.map((stop) => ({ id: stop.id, radius: stop.radius, position: islandAxisPoint(stop.along), fixed: true })),
  { id: 'olandsbron', radius: 6.8, position: ringLocalDirection(-STRAIT_CENTRE_OFFSET, farjestadenAlong), fixed: true },
]
const mainlandPockets = mainland.map((spec, index) => ({
  id: spec.id,
  radius: spec.radius,
  position: spec.fixed ? direction(spec.fixed.latitude, spec.fixed.longitude) : startingDirection(spec.id, index),
  fixed: Boolean(spec.fixed),
}))
const everything = [...mainlandPockets, ...islandPockets]

for (let iteration = 0; iteration < ITERATIONS; iteration++) {
  const cooling = 1 - iteration / ITERATIONS
  for (const pocket of mainlandPockets) {
    if (pocket.fixed) continue
    for (const other of everything) {
      if (other === pocket) continue
      const gap = surfaceDistance(pocket.position, other.position) - pocket.radius - other.radius
      if (gap < TARGET_GAP) tangentPush(pocket.position, other.position, (TARGET_GAP - gap) * 0.25)
      else tangentPush(pocket.position, other.position, (0.25 * cooling) / Math.max(1, gap * gap))
      if (isLinked(pocket.id, other.id) && gap > LINK_GAP) tangentPush(pocket.position, other.position, -(gap - LINK_GAP) * 0.02 * cooling)
    }
    const islandGap = distanceToIslandAxis(pocket.position) - ISLAND_CLEARANCE - pocket.radius
    const wantedIslandGap = pocket.id === 'badet' ? -BADET_WATER_OVERLAP : TARGET_GAP
    if (pocket.id === 'badet' && islandGap > wantedIslandGap) {
      const nearestAxis = islandAxisPoint(
        MathUtils.clamp(
          (MathUtils.radToDeg(Math.asin(pocket.position.y)) - ISLAND_CENTRE_LATITUDE) * (Math.PI / 180) * PLANET_RADIUS,
          -ISLAND_STRAIGHT_HALF_LENGTH,
          ISLAND_STRAIGHT_HALF_LENGTH,
        ),
      )
      tangentPush(pocket.position, nearestAxis, -(islandGap - wantedIslandGap) * 0.3)
    }
    if (islandGap < wantedIslandGap) {
      const nearestAxis = islandAxisPoint(
        MathUtils.clamp(
          (MathUtils.radToDeg(Math.asin(pocket.position.y)) - ISLAND_CENTRE_LATITUDE) * (Math.PI / 180) * PLANET_RADIUS,
          -ISLAND_STRAIGHT_HALF_LENGTH,
          ISLAND_STRAIGHT_HALF_LENGTH,
        ),
      )
      tangentPush(pocket.position, nearestAxis, (wantedIslandGap - islandGap) * 0.3)
    }
  }
}

function edgeGap(first: (typeof everything)[number], second: (typeof everything)[number]) {
  return surfaceDistance(first.position, second.position) - first.radius - second.radius
}

function segmentClearOfOthers(first: (typeof everything)[number], second: (typeof everything)[number]) {
  for (let step = 1; step < 20; step++) {
    const point = first.position
      .clone()
      .lerp(second.position, step / 20)
      .normalize()
    if (distanceToIslandAxis(point) < ISLAND_CLEARANCE && !islandPockets.includes(first as never)) return false
    for (const other of everything) {
      if (other === first || other === second) continue
      if (surfaceDistance(point, other.position) < other.radius + 0.8) return false
    }
  }
  return true
}

const mainlandLinks = mainlandPockets.flatMap((pocket, index) =>
  mainlandPockets
    .slice(index + 1)
    .filter((other) => edgeGap(pocket, other) < PATH_MAXIMUM_GAP && segmentClearOfOthers(pocket, other))
    .map((other) => [pocket.id, other.id, Number(edgeGap(pocket, other).toFixed(1))]),
)

const report = {
  pockets: everything.map((pocket) => ({ id: pocket.id, radius: pocket.radius, ...latitudeLongitude(pocket.position) })),
  nearestGaps: everything.map((pocket) => {
    const gaps = everything.filter((other) => other !== pocket).map((other) => ({ other: other.id, gap: edgeGap(pocket, other) }))
    const nearest = gaps.reduce((best, entry) => (entry.gap < best.gap ? entry : best))
    return `${pocket.id}: ${nearest.gap.toFixed(1)} to ${nearest.other}`
  }),
  islandClearances: mainlandPockets.map((pocket) => `${pocket.id}: ${(distanceToIslandAxis(pocket.position) - ISLAND_CLEARANCE - pocket.radius).toFixed(1)}`),
  mainlandLinks,
}
console.log(JSON.stringify(report, null, 1))
