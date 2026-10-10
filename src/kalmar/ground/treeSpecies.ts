import { Color, Vector3 } from 'three'
import { stableRandom } from '../meshParts'
import { branchToCluster, cluster, column, cone, darker, lighter, mergedParts, type Cluster } from './treeParts'

const OAK_TRUNK_COLOR = new Color('#6e5238')
const BIRCH_TRUNK_COLOR = new Color('#ece8dc')
const BIRCH_MARK_COLOR = new Color('#2b2b2e')
const BIRCH_LEAF_COLOR = new Color('#a6d46a')
const PINE_TRUNK_COLOR = new Color('#a2623a')
const PINE_LEAF_COLOR = new Color('#4d7d57')
const SPRUCE_COLORS = [new Color('#2f6644'), new Color('#356d4a'), new Color('#2b5e46')]
const BIRCH_MARK_HEIGHTS = [0.6, 1.1, 1.6]
const TRUNK_HEIGHT = 1.9
const BIRCH_FULL_HEIGHT = 3.0
const BIRCH_BOTTOM_RADIUS = 0.09
const BIRCH_TOP_RADIUS = 0.04

export type TreeSpecies = 'broadleaf' | 'birch' | 'spruce' | 'pine'

export function speciesFor(seed: number): TreeSpecies {
  const roll = stableRandom(seed * 2.31)
  if (roll < 0.5) return 'broadleaf'
  if (roll < 0.68) return 'birch'
  if (roll < 0.9) return 'spruce'
  return 'pine'
}

export function broadleafTree(seed: number, crownColor: Color) {
  const turn = stableRandom(seed * 1.3) * Math.PI * 2
  const branchCount = 2 + Math.floor(stableRandom(seed * 4.1) * 2)
  const branchStart = new Vector3(0, 1.25, 0)
  const sideClusters = Array.from({ length: branchCount }, (_, index): Cluster => {
    const angle = turn + (index / branchCount) * Math.PI * 2
    const lift = 2.15 + stableRandom(seed + index * 3.7) * 0.25
    return { centre: new Vector3(Math.cos(angle) * 0.62, lift, Math.sin(angle) * 0.62), radius: 0.5 + stableRandom(seed + index * 9.1) * 0.12, spin: angle, color: darker(crownColor, 0.92) }
  })
  const centralClusters: Cluster[] = [
    { centre: new Vector3(0, 2.0, 0), radius: 0.62, spin: turn, color: crownColor },
    { centre: new Vector3(0.05, 2.62, 0), radius: 0.52, spin: turn + 1, color: lighter(crownColor, 0.22) },
  ]
  return {
    trunk: column(0.17, 0.11, 0, TRUNK_HEIGHT, 6, OAK_TRUNK_COLOR),
    crowns: [
      column(0.07, 0.05, TRUNK_HEIGHT - 0.1, 2.62, 3, OAK_TRUNK_COLOR),
      ...sideClusters.map((side) => branchToCluster(branchStart, side, 0.09, 0.06, OAK_TRUNK_COLOR)),
      ...[...centralClusters, ...sideClusters].map(cluster),
    ],
  }
}

export function birchTree(seed: number, crownColor: Color) {
  const turn = stableRandom(seed * 1.9) * Math.PI * 2
  const leafColor = crownColor.clone().lerp(BIRCH_LEAF_COLOR, 0.55)
  const radiusAt = (height: number) => BIRCH_BOTTOM_RADIUS + (BIRCH_TOP_RADIUS - BIRCH_BOTTOM_RADIUS) * (height / BIRCH_FULL_HEIGHT)
  const marks = BIRCH_MARK_HEIGHTS.map((height, index) => column(radiusAt(height) * 1.18, radiusAt(height + 0.06) * 1.18, height + index * 0.03, height + 0.06 + index * 0.03, 5, BIRCH_MARK_COLOR))
  const sideClusters: Cluster[] = [
    { centre: new Vector3(Math.cos(turn) * 0.4, 2.0, Math.sin(turn) * 0.4), radius: 0.36, spin: turn, color: leafColor },
    { centre: new Vector3(Math.cos(turn + 3) * 0.38, 2.4, Math.sin(turn + 3) * 0.38), radius: 0.34, spin: turn + 2, color: lighter(leafColor, 0.15) },
  ]
  const centralClusters: Cluster[] = [
    { centre: new Vector3(0, 2.45, 0), radius: 0.46, squash: 0.95, spin: turn, color: leafColor },
    { centre: new Vector3(0, 3.0, 0), radius: 0.4, squash: 0.95, spin: turn + 1, color: lighter(leafColor, 0.25) },
  ]
  return {
    trunk: mergedParts([column(BIRCH_BOTTOM_RADIUS, radiusAt(TRUNK_HEIGHT), 0, TRUNK_HEIGHT, 5, BIRCH_TRUNK_COLOR), ...marks]),
    crowns: [
      column(radiusAt(TRUNK_HEIGHT - 0.1), BIRCH_TOP_RADIUS, TRUNK_HEIGHT - 0.1, BIRCH_FULL_HEIGHT, 5, BIRCH_TRUNK_COLOR),
      ...sideClusters.map((side) => branchToCluster(new Vector3(0, side.centre.y - 0.35, 0), side, 0.035, 0.025, BIRCH_TRUNK_COLOR)),
      ...[...centralClusters, ...sideClusters].map(cluster),
    ],
  }
}

export function spruceTree(seed: number) {
  const needleColor = SPRUCE_COLORS[Math.floor(stableRandom(seed * 6.7) * SPRUCE_COLORS.length)]
  const tiers = [
    { radius: 0.95, bottom: 0.5, top: 1.65 },
    { radius: 0.78, bottom: 1.05, top: 2.1 },
    { radius: 0.6, bottom: 1.6, top: 2.55 },
    { radius: 0.42, bottom: 2.15, top: 3.0 },
    { radius: 0.26, bottom: 2.7, top: 3.5 },
  ]
  return {
    trunk: column(0.14, 0.1, 0, TRUNK_HEIGHT, 5, OAK_TRUNK_COLOR),
    crowns: [
      column(0.05, 0.03, TRUNK_HEIGHT - 0.1, 3.5, 3, OAK_TRUNK_COLOR),
      ...tiers.map((tier, index) => cone(tier.radius, tier.bottom, tier.top, 7, index * 0.6 + seed, lighter(needleColor, index * 0.07))),
    ],
  }
}

export function pineTree(seed: number) {
  const turn = stableRandom(seed * 2.9) * Math.PI * 2
  const clusters: Cluster[] = [
    { centre: new Vector3(0, 2.7, 0), radius: 0.68, squash: 0.6, spin: turn, color: PINE_LEAF_COLOR },
    { centre: new Vector3(0, 3.2, 0), radius: 0.42, squash: 0.65, spin: turn + 1, color: lighter(PINE_LEAF_COLOR, 0.2) },
    { centre: new Vector3(Math.cos(turn) * 0.55, 2.2, Math.sin(turn) * 0.55), radius: 0.42, squash: 0.6, spin: turn + 2, color: darker(PINE_LEAF_COLOR, 0.92) },
  ]
  return {
    trunk: column(0.14, 0.09, 0, TRUNK_HEIGHT, 5, PINE_TRUNK_COLOR),
    crowns: [
      column(0.07, 0.04, TRUNK_HEIGHT - 0.1, 3.2, 3, PINE_TRUNK_COLOR),
      branchToCluster(new Vector3(0, 1.7, 0), clusters[2], 0.06, 0.04, PINE_TRUNK_COLOR),
      ...clusters.map(cluster),
    ],
  }
}

export function bushParts(seed: number, bushColor: Color) {
  const turn = stableRandom(seed * 3.3) * Math.PI * 2
  const blobs: Cluster[] = [
    { centre: new Vector3(0, 0.34, 0), radius: 0.4, squash: 0.8, spin: turn, color: bushColor },
    { centre: new Vector3(Math.cos(turn) * 0.38, 0.26, Math.sin(turn) * 0.38), radius: 0.32, squash: 0.8, spin: turn + 1, color: darker(bushColor, 0.92) },
    { centre: new Vector3(Math.cos(turn + 2.2) * 0.34, 0.24, Math.sin(turn + 2.2) * 0.34), radius: 0.3, squash: 0.8, spin: turn + 2, color: darker(bushColor, 0.88) },
    { centre: new Vector3(Math.cos(turn + 4.1) * 0.12, 0.62, Math.sin(turn + 4.1) * 0.12), radius: 0.26, squash: 0.8, spin: turn + 3, color: lighter(bushColor, 0.25) },
  ]
  return { trunk: column(0.06, 0.05, 0, 0.5, 3, OAK_TRUNK_COLOR), crowns: blobs.map(cluster) }
}
