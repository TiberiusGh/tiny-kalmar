import { BufferGeometry, Color, Float32BufferAttribute, OctahedronGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paintedGeometry, pick, stableRandom } from '../meshParts'
import { cluster, column, cone, darker, lighter } from './treeParts'

const REED_COLORS = [new Color('#9aa65a'), new Color('#8a9a4e'), new Color('#b3b26a')]
const CATTAIL_COLOR = new Color('#6b4a2e')
const LILY_PAD_COLORS = [new Color('#4f9a52'), new Color('#5fae5a'), new Color('#45894a')]
const LILY_FLOWER_COLORS = [new Color('#f6f2ea'), new Color('#f2b7c8')]
const LILY_HEART_COLOR = new Color('#f2cf4a')
export const FERN_COLORS = [new Color('#5d9e48'), new Color('#6fae52'), new Color('#4e8c41')]
const MUSHROOM_STEM_COLOR = new Color('#efe6d2')
const MUSHROOM_CAP_COLORS = [new Color('#c8402f'), new Color('#9a6a3c'), new Color('#b5824a')]
export const SHRUB_COLORS = [new Color('#4f7d45'), new Color('#5a8a4a')]
const BERRY_COLORS = [new Color('#3a4f8c'), new Color('#c0303a')]
export const TUFT_COLORS = [new Color('#6e9f55'), new Color('#7aa95c')]
const BLOSSOM_COLORS = [new Color('#f2d24b'), new Color('#f4f1e6'), new Color('#b07ad0'), new Color('#e48bb0'), new Color('#5b8fd6')]
const JUNIPER_COLORS = [new Color('#3f6b45'), new Color('#466f48'), new Color('#37603f')]
const LILY_PAD_NOTCH_RADIANS = 0.9
const LILY_PAD_SEGMENTS = 7

function geometryFromCorners(corners: Vector3[], color: Color) {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      corners.flatMap((corner) => corner.toArray()),
      3,
    ),
  )
  geometry.computeVertexNormals()
  return paintedGeometry(geometry, color)
}

function bead(centre: Vector3, radius: number, color: Color) {
  const geometry = new OctahedronGeometry(radius, 0)
  geometry.deleteAttribute('uv')
  return paintedGeometry(geometry.translate(centre.x, centre.y, centre.z), color)
}

function blade(base: Vector3, tip: Vector3, width: number, color: Color) {
  const across = new Vector3(tip.z - base.z, 0, base.x - tip.x).normalize().multiplyScalar(width)
  if (across.lengthSq() === 0) across.set(width, 0, 0)
  const toward = tip
    .clone()
    .sub(base)
    .setY(0)
    .normalize()
    .multiplyScalar(width * 0.8)
  const left = base.clone().add(across)
  const right = base.clone().sub(across)
  const back = base.clone().sub(toward)
  return geometryFromCorners([left, tip, right, right, tip, back, back, tip, left], color)
}

function pointAround(radius: number, angle: number, height = 0) {
  return new Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius)
}

function cattail(base: Vector3, height: number, lean: Vector3) {
  const top = base
    .clone()
    .add(new Vector3(0, height, 0))
    .add(lean)
  const stem = blade(base, top.clone().add(new Vector3(0, 0.12, 0)), 0.018, REED_COLORS[1])
  const head = column(0.035, 0.035, 0, 0.16, 5, CATTAIL_COLOR).translate(top.x, top.y - 0.16, top.z)
  return [stem, head]
}

export function reedClump(seed: number) {
  const bladeCount = 6 + Math.floor(stableRandom(seed * 1.3) * 4)
  const blades = Array.from({ length: bladeCount }, (_, index) => {
    const angle = (index / bladeCount) * Math.PI * 2 + stableRandom(seed + index * 3.1) * 0.8
    const base = pointAround(0.08 * stableRandom(seed + index * 1.9), angle)
    const height = 0.55 + stableRandom(seed + index * 5.3) * 0.5
    const tip = base.clone().add(pointAround(0.12 + stableRandom(seed + index * 7.1) * 0.2, angle, height))
    return blade(base, tip, 0.03, pick(REED_COLORS, seed + index * 2.7))
  })
  const cattailCount = 1 + Math.floor(stableRandom(seed * 2.1) * 3)
  const cattails = Array.from({ length: cattailCount }, (_, index) => {
    const angle = stableRandom(seed + index * 9.7) * Math.PI * 2
    return cattail(pointAround(0.05, angle), 0.75 + stableRandom(seed + index * 4.4) * 0.3, pointAround(0.06, angle))
  })
  return mergeGeometries([...blades, ...cattails.flat()])
}

function lilyPadDisc(radius: number, color: Color) {
  const notchStart = LILY_PAD_NOTCH_RADIANS / 2
  const span = Math.PI * 2 - LILY_PAD_NOTCH_RADIANS
  const rim = Array.from({ length: LILY_PAD_SEGMENTS + 1 }, (_, step) => pointAround(radius, notchStart + (step / LILY_PAD_SEGMENTS) * span))
  const centre = new Vector3()
  const corners = rim.slice(0, -1).flatMap((point, index) => [centre, rim[index + 1], point])
  return geometryFromCorners(corners, color)
}

export function lilyPads(seed: number) {
  const padCount = 2 + Math.floor(stableRandom(seed * 1.7) * 3)
  const pads = Array.from({ length: padCount }, (_, index) => {
    const radius = 0.1 + stableRandom(seed + index * 2.3) * 0.08
    const offset = index === 0 ? new Vector3() : pointAround(0.18 + stableRandom(seed + index * 3.9) * 0.12, stableRandom(seed + index * 5.1) * Math.PI * 2)
    return lilyPadDisc(radius, pick(LILY_PAD_COLORS, seed + index * 1.1))
      .rotateY(stableRandom(seed + index * 6.7) * Math.PI * 2)
      .translate(offset.x, index * 0.002, offset.z)
  })
  if (stableRandom(seed * 4.3) > 0.5) return mergeGeometries(pads)
  const flower = cone(0.06, 0, 0.06, 5, stableRandom(seed) * Math.PI, pick(LILY_FLOWER_COLORS, seed * 3.3))
  return mergeGeometries([...pads, flower, bead(new Vector3(0, 0.05, 0), 0.02, LILY_HEART_COLOR)])
}

function fernFrond(angle: number, length: number, color: Color) {
  const base = new Vector3(0, 0.02, 0)
  const ridge = pointAround(length * 0.45, angle, length * 0.42)
  const left = pointAround(length * 0.42, angle + 0.32, length * 0.3)
  const right = pointAround(length * 0.42, angle - 0.32, length * 0.3)
  const tip = pointAround(length, angle, length * 0.18)
  return geometryFromCorners([base, left, ridge, base, ridge, right, left, tip, ridge, ridge, tip, right], color)
}

export function fern(seed: number) {
  const frondCount = 5 + Math.floor(stableRandom(seed * 1.9) * 3)
  const color = pick(FERN_COLORS, seed)
  return mergeGeometries(
    Array.from({ length: frondCount }, (_, index) => {
      const angle = (index / frondCount) * Math.PI * 2 + stableRandom(seed + index * 2.9) * 0.5
      return fernFrond(angle, 0.32 + stableRandom(seed + index * 3.7) * 0.14, index % 2 === 0 ? color : lighter(color, 0.15))
    }),
  )
}

function mushroom(position: Vector3, scale: number, capColor: Color, spin: number) {
  const stemHeight = 0.09 * scale
  const stem = column(0.022 * scale, 0.028 * scale, 0, stemHeight, 5, MUSHROOM_STEM_COLOR)
  const cap = cone(0.075 * scale, stemHeight * 0.85, stemHeight + 0.05 * scale, 6, spin, capColor)
  return [stem, cap].map((part) => part.translate(position.x, position.y, position.z))
}

export function mushroomCluster(seed: number) {
  const capColor = pick(MUSHROOM_CAP_COLORS, seed * 1.3)
  const count = 1 + Math.floor(stableRandom(seed * 2.7) * 3)
  return mergeGeometries(
    Array.from({ length: count }, (_, index) => {
      const offset = index === 0 ? new Vector3() : pointAround(0.11, (index / count) * Math.PI * 2 + stableRandom(seed) * 3)
      return mushroom(offset, 1 - index * 0.25, capColor, stableRandom(seed + index) * Math.PI)
    }).flat(),
  )
}

export function berryShrub(seed: number) {
  const color = pick(SHRUB_COLORS, seed)
  const berryColor = pick(BERRY_COLORS, seed * 2.3)
  const leaves = [
    cluster({ centre: new Vector3(0, 0.1, 0), radius: 0.17, squash: 0.6, spin: stableRandom(seed) * 3, color }),
    cluster({ centre: new Vector3(0.14, 0.07, 0.05), radius: 0.12, squash: 0.6, spin: stableRandom(seed * 1.4) * 3, color: lighter(color, 0.12) }),
  ]
  const berries = Array.from({ length: 4 }, (_, index) => bead(pointAround(0.13, index * 1.7 + seed, 0.12 + (index % 2) * 0.03), 0.025, berryColor))
  return mergeGeometries([...leaves, ...berries])
}

export function wildflowerClump(seed: number) {
  const leafColor = pick(TUFT_COLORS, seed)
  const blossomColor = pick(BLOSSOM_COLORS, seed * 1.9)
  const stemCount = 3 + Math.floor(stableRandom(seed * 3.1) * 3)
  const stems = Array.from({ length: stemCount }, (_, index) => {
    const angle = (index / stemCount) * Math.PI * 2 + stableRandom(seed + index) * 0.6
    const base = pointAround(0.03 + stableRandom(seed + index * 2.2) * 0.06, angle)
    const head = base.clone().add(pointAround(0.05, angle, 0.18 + stableRandom(seed + index * 4.3) * 0.12))
    const headColor = index % 3 === 2 ? lighter(blossomColor, 0.3) : blossomColor
    return [blade(base, head, 0.014, leafColor), bead(head, 0.06, headColor)]
  })
  const leaves = Array.from({ length: 3 }, (_, index) => {
    const angle = index * 2.1 + stableRandom(seed * 5.3)
    return blade(new Vector3(), pointAround(0.14, angle, 0.07), 0.035, darker(leafColor, 0.9))
  })
  return mergeGeometries([...stems.flat(), ...leaves])
}

function columnarJuniper(seed: number, color: Color) {
  const height = 0.9 + stableRandom(seed * 1.3) * 0.7
  const lean = new Vector3((stableRandom(seed * 2.1) - 0.5) * 0.12, 0, (stableRandom(seed * 2.9) - 0.5) * 0.12)
  const tiers = [
    { share: 0.28, radius: 0.3, color: darker(color, 0.92) },
    { share: 0.58, radius: 0.25, color },
    { share: 0.84, radius: 0.18, color: lighter(color, 0.1) },
  ]
  const crowns = tiers.map((tier, index) =>
    cluster({
      centre: lean
        .clone()
        .multiplyScalar(tier.share * 2)
        .setY(height * tier.share),
      radius: tier.radius,
      squash: 1.35,
      spin: stableRandom(seed + index) * 3,
      color: tier.color,
    }),
  )
  return mergeGeometries([...crowns, cone(0.1, height * 0.9, height * 1.08, 5, seed, lighter(color, 0.08)).translate(lean.x * 2, 0, lean.z * 2)])
}

function spreadingJuniper(seed: number, color: Color) {
  const lobes = Array.from({ length: 3 }, (_, index) => {
    const centre = pointAround(index === 0 ? 0 : 0.28, index * 2.3 + seed, 0.16 - index * 0.03)
    return cluster({ centre, radius: 0.3 - index * 0.05, squash: 0.55, spin: stableRandom(seed + index) * 3, color: index === 1 ? lighter(color, 0.1) : color })
  })
  return mergeGeometries(lobes)
}

export function juniper(seed: number) {
  const color = pick(JUNIPER_COLORS, seed)
  if (stableRandom(seed * 5.9) < 0.35) return spreadingJuniper(seed, color)
  return columnarJuniper(seed, color)
}
