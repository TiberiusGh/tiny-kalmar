import { BufferGeometry, Color, Vector3 } from 'three'
import { stableRandom } from '../meshParts'
import { branchToCluster, column, cone, darker, detailedCluster, lighter, mergedParts, outwardBranch, type Cluster } from './treeParts'

const OAK_TRUNK_COLOR = new Color('#6e5238')
const BIRCH_TRUNK_COLOR = new Color('#ece8dc')
const BIRCH_MARK_COLOR = new Color('#2b2b2e')
const BIRCH_LEAF_COLOR = new Color('#a6d46a')
const PINE_TRUNK_COLOR = new Color('#a2623a')
const PINE_LEAF_COLOR = new Color('#4d7d57')
const SPRUCE_COLORS = [new Color('#2f6644'), new Color('#356d4a'), new Color('#2b5e46')]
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
  const trunk = column(0.17, 0.1, 0, TRUNK_HEIGHT, 6, OAK_TRUNK_COLOR)
  const upperTrunk = column(0.08, 0.04, TRUNK_HEIGHT, 2.4, 5, OAK_TRUNK_COLOR)

  const branchCount = 3 + Math.floor(stableRandom(seed * 5.2) * 2)
  const branchCentres: Vector3[] = []
  const leafClusters: Array<Cluster & { detail?: number }> = [
    { centre: new Vector3(0, 2.4, 0), radius: 0.55, squash: 0.78, spin: stableRandom(seed * 6.8) * Math.PI * 2, color: lighter(crownColor, 0.3), detail: 1 },
  ]

  for (let index = 0; index < branchCount; index++) {
    const angle = stableRandom(seed + index * 7.1) * Math.PI * 2
    const radial = 0.25 + stableRandom(seed + index * 1.9) * 0.3
    const height = 2.05 + stableRandom(seed + index * 3.3) * 0.6
    const centre = new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial)
    branchCentres.push(centre)
    leafClusters.push({
      centre,
      radius: 0.3 + stableRandom(seed + index * 8.3) * 0.25,
      squash: 0.72 + stableRandom(seed + index * 2.6) * 0.2,
      spin: stableRandom(seed + index * 4.7) * Math.PI * 2,
      color: index % 2 === 0 ? darker(crownColor, 0.88) : lighter(crownColor, 0.1),
      detail: 1,
    })
  }

  const extraCount = 3 + Math.floor(stableRandom(seed * 9.4) * 2)
  for (let index = 0; index < extraCount; index++) {
    const angle = stableRandom(seed + index * 5.6) * Math.PI * 2
    const radial = 0.18 + stableRandom(seed + index * 2.2) * 0.22
    const height = 2.15 + stableRandom(seed + index * 7.7) * 0.5
    leafClusters.push({
      centre: new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial),
      radius: 0.28 + stableRandom(seed + index * 12.1) * 0.2,
      squash: 0.78,
      spin: stableRandom(seed + index * 3.2) * Math.PI * 2,
      color: darker(crownColor, 0.95),
      detail: 1,
    })
  }

  const branches = branchCentres.map((centre) => branchToCluster(new Vector3(0, 1.9, 0), { centre, radius: 0 }, 0.07, 0.04, OAK_TRUNK_COLOR))
  return { trunk, crowns: [upperTrunk, ...branches, ...leafClusters.map(detailedCluster)] }
}

export function birchTree(seed: number, crownColor: Color) {
  const leafColor = crownColor.clone().lerp(BIRCH_LEAF_COLOR, 0.55)
  const radiusAt = (height: number) => BIRCH_BOTTOM_RADIUS + (BIRCH_TOP_RADIUS - BIRCH_BOTTOM_RADIUS) * (height / BIRCH_FULL_HEIGHT)

  const markCount = 3 + Math.floor(stableRandom(seed * 4.3) * 3)
  const marks = Array.from({ length: markCount }, (_, index) => {
    const height = 0.45 + stableRandom(seed + index * 2.2) * 0.9
    return column(radiusAt(height) * 1.18, radiusAt(height + 0.05) * 1.18, height, height + 0.05, 5, BIRCH_MARK_COLOR)
  })

  const trunk = mergedParts([column(BIRCH_BOTTOM_RADIUS, radiusAt(TRUNK_HEIGHT), 0, TRUNK_HEIGHT, 5, BIRCH_TRUNK_COLOR), ...marks])
  const upperTrunk = column(radiusAt(TRUNK_HEIGHT - 0.1), BIRCH_TOP_RADIUS, TRUNK_HEIGHT - 0.1, BIRCH_FULL_HEIGHT, 5, BIRCH_TRUNK_COLOR)

  const branchCount = 4 + Math.floor(stableRandom(seed * 6.1) * 3)
  const leafClusters: Array<Cluster & { detail?: number }> = [
    { centre: new Vector3(0, 2.4, 0), radius: 0.3, squash: 0.92, spin: stableRandom(seed * 5.5) * Math.PI * 2, color: leafColor, detail: 1 },
  ]
  const branchStartHeights = [1.6, 1.8, 2.0, 2.2, 2.4, 2.6]

  for (let index = 0; index < branchCount; index++) {
    const angle = stableRandom(seed + index * 8.2) * Math.PI * 2
    const radial = 0.28 + stableRandom(seed + index * 3.1) * 0.2
    const height = 2.15 + stableRandom(seed + index * 4.6) * 0.45
    const centre = new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial)
    leafClusters.push({
      centre,
      radius: 0.2 + stableRandom(seed + index * 7.7) * 0.14,
      squash: 0.9 + stableRandom(seed + index * 1.8) * 0.1,
      spin: stableRandom(seed + index * 3.9) * Math.PI * 2,
      color: index % 2 === 0 ? lighter(leafColor, 0.2) : darker(leafColor, 0.92),
      detail: 1,
    })
  }

  const extraCount = 1 + Math.floor(stableRandom(seed * 9.3) * 2)
  for (let index = 0; index < extraCount; index++) {
    const angle = stableRandom(seed + index * 7.4) * Math.PI * 2
    const radial = 0.22 + stableRandom(seed + index * 2.6) * 0.2
    const height = 2.1 + stableRandom(seed + index * 4.5) * 0.35
    leafClusters.push({
      centre: new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial),
      radius: 0.18 + stableRandom(seed + index * 8.5) * 0.1,
      squash: 0.92,
      spin: stableRandom(seed + index * 5.1) * Math.PI * 2,
      color: lighter(leafColor, 0.14),
      detail: 1,
    })
  }

  const branchClusters = leafClusters.slice(1, branchCount + 1)
  const branches = branchClusters.map((cluster, index) => branchToCluster(new Vector3(0, branchStartHeights[index % branchStartHeights.length], 0), cluster, 0.035, 0.02, BIRCH_TRUNK_COLOR))

  return { trunk, crowns: [upperTrunk, ...branches, ...leafClusters.map(detailedCluster)] }
}

export function spruceTree(seed: number) {
  const needleColor = SPRUCE_COLORS[Math.floor(stableRandom(seed * 6.7) * SPRUCE_COLORS.length)]
  const trunk = column(0.14, 0.1, 0, TRUNK_HEIGHT, 5, OAK_TRUNK_COLOR)
  const upperTrunk = column(0.05, 0.03, TRUNK_HEIGHT, 3.6, 5, OAK_TRUNK_COLOR)

  const tierCount = 8 + Math.floor(stableRandom(seed * 3.4) * 3)
  const crowns: BufferGeometry[] = []

  for (let tierIndex = 0; tierIndex < tierCount; tierIndex++) {
    const tierHeight = 0.5 + (tierIndex / (tierCount - 1)) * (3.6 - 0.5)
    const tierRotation = stableRandom(seed + tierIndex * 4.1) * Math.PI * 2
    const branchCount = 6 + Math.floor(stableRandom(seed + tierIndex * 11.2) * 3)
    const tierLength = 0.55 - (tierIndex / (tierCount - 1)) * 0.42
    const baseRadius = 0.045 + stableRandom(seed + tierIndex * 2.8) * 0.025

    for (let branchIndex = 0; branchIndex < branchCount; branchIndex++) {
      const angle = tierRotation + (branchIndex / branchCount) * Math.PI * 2 + stableRandom(seed + tierIndex * 17 + branchIndex) * 0.22
      const droop = 0.18 + stableRandom(seed + tierIndex * 5.2 + branchIndex) * 0.18
      const branchLength = tierLength * (0.8 + stableRandom(seed + tierIndex * 9.1 + branchIndex) * 0.35)
      const color = lighter(needleColor, tierIndex * 0.07 + branchIndex * 0.025)
      crowns.push(outwardBranch(branchLength, baseRadius, angle, droop, 5, color))
    }
  }

  const topSpike = cone(0.1, 3.55, 3.68, 5, seed, lighter(needleColor, 0.35))
  return { trunk, crowns: [upperTrunk, ...crowns, topSpike] }
}

export function pineTree(seed: number) {
  const trunk = column(0.14, 0.09, 0, TRUNK_HEIGHT, 5, PINE_TRUNK_COLOR)

  const leanAngle = stableRandom(seed * 1.1) * Math.PI * 2
  const leanDistance = 0.08 + stableRandom(seed * 5.9) * 0.08
  const topPoint = new Vector3(Math.cos(leanAngle) * leanDistance, 3.05, Math.sin(leanAngle) * leanDistance)
  const upperTrunk = branchToCluster(new Vector3(0, TRUNK_HEIGHT, 0), { centre: topPoint, radius: 0 }, 0.07, 0.045, PINE_TRUNK_COLOR)

  const branchCount = 3 + Math.floor(stableRandom(seed * 2.7) * 2)
  const clusterCount = 5 + Math.floor(stableRandom(seed * 4.6) * 3)
  const needleClusters: Array<Cluster & { detail?: number }> = []

  const startOrigin = new Vector3(topPoint.x * 0.5, 2.4, topPoint.z * 0.5)

  for (let index = 0; index < clusterCount; index++) {
    const angle = leanAngle + stableRandom(seed + index * 6.2) * Math.PI * 1.35 - 0.65
    const radial = 0.28 + stableRandom(seed + index * 2.1) * 0.22
    const height = 2.4 + stableRandom(seed + index * 5.3) * 0.95
    const squash = 0.42 + stableRandom(seed + index * 3.6) * 0.08
    const color = index % 2 === 0 ? PINE_LEAF_COLOR.clone().multiplyScalar(0.85 + stableRandom(seed + index * 7.9) * 0.25) : lighter(PINE_LEAF_COLOR, 0.2)
    needleClusters.push({
      centre: new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial),
      radius: 0.34 + stableRandom(seed + index * 9.3) * 0.14,
      squash,
      spin: stableRandom(seed + index * 10.5) * Math.PI * 2,
      color,
      detail: 1,
    })
  }

  const branches = needleClusters.slice(0, branchCount).map((cluster) => branchToCluster(startOrigin, cluster, 0.05, 0.03, PINE_TRUNK_COLOR))
  return { trunk, crowns: [upperTrunk, ...branches, ...needleClusters.map(detailedCluster)] }
}

export function bushParts(seed: number, bushColor: Color) {
  const trunk = column(0.06, 0.05, 0, 0.5, 3, OAK_TRUNK_COLOR)
  const blobCount = 6 + Math.floor(stableRandom(seed * 3.8) * 4)
  const blobs: BufferGeometry[] = []

  for (let index = 0; index < blobCount; index++) {
    const angle = stableRandom(seed + index * 5.1) * Math.PI * 2
    const radial = stableRandom(seed + index * 2.3) * 0.38
    const height = 0.22 + stableRandom(seed + index * 4.6) * 0.24
    const radius = 0.16 + stableRandom(seed + index * 7.7) * 0.16
    const squash = 0.7 + stableRandom(seed + index * 1.9) * 0.2
    const color = index % 3 === 0 ? lighter(bushColor, 0.28) : darker(bushColor, 0.92 - stableRandom(seed + index * 6.5) * 0.08)
    blobs.push(detailedCluster({ centre: new Vector3(Math.cos(angle) * radial, height, Math.sin(angle) * radial), radius, squash, spin: stableRandom(seed + index * 3.3) * Math.PI * 2, color, detail: 1 }))
  }

  return { trunk, crowns: blobs }
}
