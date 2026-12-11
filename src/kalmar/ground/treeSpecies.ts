import { Color, Vector3 } from 'three'
import { stableRandom } from '../meshParts'
import { branchToCluster, cluster, column, darker, lighter, mergedParts, skirt, type Cluster } from './treeParts'

const OAK_TRUNK_COLOR = new Color('#6e5238')
const BIRCH_TRUNK_COLOR = new Color('#ece8dc')
const BIRCH_MARK_COLOR = new Color('#2b2b2e')
export const BIRCH_LEAF_COLOR = new Color('#a6d46a')
const PINE_TRUNK_COLOR = new Color('#b0673a')
export const PINE_NEEDLE_COLORS = [new Color('#3f6f4c'), new Color('#4a7b52'), new Color('#365f45')]
export const SPRUCE_COLORS = [new Color('#35704c'), new Color('#3b7752'), new Color('#316849')]
const SPRUCE_TRUNK_COLOR = new Color('#5c4330')
const TRUNK_HEIGHT = 1.9
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export type TreeSpecies = 'broadleaf' | 'birch' | 'spruce' | 'pine'

export function speciesFor(seed: number): TreeSpecies {
  const roll = stableRandom(seed * 2.31)
  if (roll < 0.5) return 'broadleaf'
  if (roll < 0.68) return 'birch'
  if (roll < 0.9) return 'spruce'
  return 'pine'
}

function domeClusters(options: {
  seed: number
  count: number
  centreHeight: number
  spread: number
  height: number
  radii: [number, number]
  color: Color
}): Cluster[] {
  return Array.from({ length: options.count }, (_, index) => {
    const share = (index + 0.5) / options.count
    const angle = index * GOLDEN_ANGLE + stableRandom(options.seed * 1.7) * Math.PI * 2
    const distance = Math.sqrt(1 - share) * options.spread
    const height = options.centreHeight + (share - 0.35) * options.height
    const radius = options.radii[0] + stableRandom(options.seed + index * 4.3) * (options.radii[1] - options.radii[0])
    const color = share > 0.6 ? lighter(options.color, 0.12 + share * 0.15) : darker(options.color, 0.82 + share * 0.2)
    return { centre: new Vector3(Math.cos(angle) * distance, height, Math.sin(angle) * distance), radius, squash: 0.78, spin: angle, color }
  })
}

function limbsTowards(clusters: Cluster[], start: Vector3, startRadius: number, endRadius: number, color: Color) {
  return clusters.map((target) => branchToCluster(start, target, startRadius, endRadius, color))
}

export function broadleafTree(seed: number, crownColor: Color) {
  const clusters = domeClusters({ seed, count: 10, centreHeight: 2.35, spread: 0.72, height: 1.1, radii: [0.34, 0.5], color: crownColor })
  const outerClusters = clusters.filter((candidate) => Math.hypot(candidate.centre.x, candidate.centre.z) > 0.35).slice(0, 4)
  return {
    trunk: column(0.17, 0.12, 0, TRUNK_HEIGHT, 6, OAK_TRUNK_COLOR),
    crowns: [
      column(0.12, 0.06, TRUNK_HEIGHT - 0.1, 2.5, 5, OAK_TRUNK_COLOR),
      ...limbsTowards(outerClusters, new Vector3(0, 1.55, 0), 0.08, 0.045, OAK_TRUNK_COLOR),
      ...clusters.map(cluster),
    ],
  }
}

function birchMarks(radiusAt: (height: number) => number, seed: number) {
  return Array.from({ length: 5 }, (_, index) => {
    const height = 0.35 + index * 0.33 + stableRandom(seed + index * 5.1) * 0.12
    return column(radiusAt(height) * 1.15, radiusAt(height + 0.05) * 1.15, height, height + 0.05, 5, BIRCH_MARK_COLOR)
  })
}

export function birchTree(seed: number, crownColor: Color) {
  const fullHeight = 3.3
  const radiusAt = (height: number) => 0.09 - 0.05 * (height / fullHeight)
  const leafColor = crownColor.clone().lerp(BIRCH_LEAF_COLOR, 0.55)
  const clusters = Array.from({ length: 8 }, (_, index): Cluster => {
    const angle = index * GOLDEN_ANGLE * 1.3 + stableRandom(seed * 3.1) * Math.PI * 2
    const height = 1.85 + (index / 7) * 1.35
    const distance = 0.2 + Math.sin((index / 7) * Math.PI) * 0.26
    const shade = index % 3 === 0 ? lighter(leafColor, 0.2) : darker(leafColor, 0.9 + stableRandom(seed + index) * 0.08)
    return {
      centre: new Vector3(Math.cos(angle) * distance, height, Math.sin(angle) * distance),
      radius: 0.24 + stableRandom(seed + index * 2.9) * 0.08,
      squash: 1.05,
      spin: angle,
      color: shade,
    }
  })
  return {
    trunk: mergedParts([column(radiusAt(0), radiusAt(TRUNK_HEIGHT), 0, TRUNK_HEIGHT, 6, BIRCH_TRUNK_COLOR), ...birchMarks(radiusAt, seed)]),
    crowns: [
      column(radiusAt(TRUNK_HEIGHT - 0.1), 0.02, TRUNK_HEIGHT - 0.1, fullHeight, 5, BIRCH_TRUNK_COLOR),
      ...clusters
        .filter((_, index) => index % 2 === 0)
        .map((target) => branchToCluster(new Vector3(0, target.centre.y - 0.3, 0), target, 0.03, 0.018, BIRCH_TRUNK_COLOR)),
      ...clusters.map(cluster),
    ],
  }
}

export function spruceTree(seed: number) {
  const tierCount = 7
  const baseColor = SPRUCE_COLORS[Math.floor(stableRandom(seed * 6.7) * SPRUCE_COLORS.length)]
  const tiers = Array.from({ length: tierCount }, (_, index) => {
    const share = index / (tierCount - 1)
    const radius = 1.0 - share * 0.78
    const bottom = 0.45 + share * 2.55
    const top = bottom + 0.95 - share * 0.25
    const color = index % 2 === 0 ? lighter(baseColor, share * 0.18) : darker(baseColor, 0.9 + share * 0.1)
    return skirt(radius, bottom, top, 7, stableRandom(seed + index * 3.7) * Math.PI * 2, color)
  })
  return {
    trunk: column(0.15, 0.1, 0, TRUNK_HEIGHT, 6, SPRUCE_TRUNK_COLOR),
    crowns: [column(0.08, 0.03, TRUNK_HEIGHT - 0.1, 3.4, 4, SPRUCE_TRUNK_COLOR), ...tiers, skirt(0.12, 3.35, 3.7, 4, seed, lighter(baseColor, 0.25))],
  }
}

export function pineTree(seed: number) {
  const lean = (stableRandom(seed * 5.3) - 0.5) * 0.3
  const leanAngle = stableRandom(seed * 2.9) * Math.PI * 2
  const crownCentre = new Vector3(Math.cos(leanAngle) * lean, 2.95, Math.sin(leanAngle) * lean)
  const clusters = Array.from({ length: 6 }, (_, index): Cluster => {
    const angle = leanAngle + index * GOLDEN_ANGLE * 1.6
    const distance = index === 0 ? 0 : 0.42 + stableRandom(seed + index * 2.3) * 0.22
    const height = crownCentre.y + (index === 0 ? 0.3 : (stableRandom(seed + index * 4.1) - 0.5) * 0.5)
    const color = PINE_NEEDLE_COLORS[(index + Math.floor(stableRandom(seed) * 3)) % PINE_NEEDLE_COLORS.length]
    return {
      centre: new Vector3(crownCentre.x + Math.cos(angle) * distance, height, crownCentre.z + Math.sin(angle) * distance),
      radius: 0.36 + stableRandom(seed + index * 7.7) * 0.12,
      squash: 0.45,
      spin: angle,
      color: index === 0 ? lighter(color, 0.15) : color,
    }
  })
  const upperTrunkTop = crownCentre.clone().setY(3.05)
  return {
    trunk: column(0.14, 0.1, 0, TRUNK_HEIGHT, 6, PINE_TRUNK_COLOR),
    crowns: [
      branchToCluster(new Vector3(0, TRUNK_HEIGHT - 0.1, 0), { centre: upperTrunkTop, radius: 0, color: PINE_TRUNK_COLOR }, 0.1, 0.06, PINE_TRUNK_COLOR),
      ...limbsTowards(clusters.slice(1), upperTrunkTop.clone().setY(2.75), 0.05, 0.03, PINE_TRUNK_COLOR),
      branchToCluster(
        new Vector3(0, 1.5, 0),
        { centre: new Vector3(Math.cos(leanAngle + 2) * 0.45, 1.75, Math.sin(leanAngle + 2) * 0.45), radius: 0, color: PINE_TRUNK_COLOR },
        0.035,
        0.015,
        PINE_TRUNK_COLOR,
      ),
      ...clusters.map(cluster),
    ],
  }
}

export function bushParts(seed: number, bushColor: Color) {
  const turn = stableRandom(seed * 3.3) * Math.PI * 2
  const blobs = Array.from({ length: 7 }, (_, index): Cluster => {
    const isCentre = index === 0
    const angle = turn + index * GOLDEN_ANGLE
    const distance = isCentre ? 0 : 0.2 + stableRandom(seed + index * 2.3) * 0.14
    const radius = isCentre ? 0.34 : 0.17 + stableRandom(seed + index * 7.7) * 0.1
    const height = isCentre ? 0.32 : 0.18 + stableRandom(seed + index * 4.6) * 0.22
    const color = index % 3 === 2 ? lighter(bushColor, 0.25) : darker(bushColor, 0.86 + stableRandom(seed + index * 6.5) * 0.12)
    return { centre: new Vector3(Math.cos(angle) * distance, height, Math.sin(angle) * distance), radius, squash: 0.82, spin: angle, color }
  })
  return { trunk: column(0.06, 0.05, 0, 0.4, 4, OAK_TRUNK_COLOR), crowns: blobs.map(cluster) }
}
