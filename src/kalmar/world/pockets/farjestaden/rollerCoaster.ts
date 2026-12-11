import { Color, Vector3 } from 'three'
import { lathe, prism, surfacePoint } from '../../../buildings/primitives'
import { LAND_TOP_RADIUS } from '../../../projection'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { addFaceLabel } from '../../signLabels'
import { ALONG, APPLE_DISTANCE, COASTER_CENTRE, OUTWARD, TRACK_LENGTH, trackPoseAt, trackPosesEvery, type TrackPose } from './appelmaskenTrack'

export const RAIL_HALF_GAUGE = 0.12
export const RAIL_TOP_LIFT = 0.03
export const STATION_STOP_DISTANCE = 1.2
export const STATION_TRAIN_LENGTH = 2.8
const RAIL_RADIUS = 0.028
const SPINE_RADIUS = 0.045
const SPINE_DROP = 0.075
const TUBE_SIDES = 6
const SWEEP_SPACING = 0.08
const TIE_SPACING = 0.24
const SUPPORT_SPACING = 0.85
const SUPPORT_HALF_SIZE = 0.035
const SUPPORT_MINIMUM_HEIGHT = 0.25
const SUPPORT_TRACK_CLEARANCE = 0.4
const APPLE_SIDES = 14
const APPLE_SCALE = 0.75
const TUNNEL_MOUTH_RADIUS = 0.26
const PLATFORM_OFFSET = 0.52
const PLATFORM_HALF_WIDTH = 0.3
const PLATFORM_HEIGHT = 0.14
const CANOPY_HEIGHT = 1.95
const NAME_BOARD_SIDE_OFFSET = 0.78
const NAME_BOARD_HALF_LENGTH = 0.75
const NAME_BOARD_RISE = 0.42
const FENCE_ALONG_RADIUS = 2.95
const FENCE_OUTWARD_RADIUS = 2.05
const FENCE_SEGMENTS = 28
const FENCE_GAP_SEGMENTS = [14, 24]

const COLORS = {
  rail: new Color('#c8302f'),
  spine: new Color('#f2c230'),
  tie: new Color('#8a1f1d'),
  support: new Color('#3f8f4e'),
  apple: new Color('#d23a2c'),
  appleShade: new Color('#a82a22'),
  tunnel: new Color('#2b1d1a'),
  stem: new Color('#5a3a22'),
  leaf: new Color('#5fa83e'),
  platform: new Color('#c9b48a'),
  post: new Color('#f4f1e8'),
  canopy: new Color('#3f8f4e'),
  canopyTrim: new Color('#f2c230'),
  nameBoard: new Color('#d23a2c'),
}

interface TrackFrame {
  centre: Vector3
  forward: Vector3
  up: Vector3
  side: Vector3
}

function worldPoint(pose: TrackPose) {
  return surfacePoint(pose.point, pose.height)
}

export function trackFrameAt(distance: number): TrackFrame {
  const centre = worldPoint(trackPoseAt(distance))
  const forward = worldPoint(trackPoseAt(distance + 0.05))
    .sub(worldPoint(trackPoseAt(distance - 0.05)))
    .normalize()
  const side = new Vector3().crossVectors(forward, centre.clone().normalize()).normalize()
  const up = new Vector3().crossVectors(side, forward).normalize()
  return { centre, forward, up, side }
}

function offsetPoint(frame: TrackFrame, sideways: number, upwards: number) {
  return frame.centre.clone().addScaledVector(frame.side, sideways).addScaledVector(frame.up, upwards)
}

function ringAround(centre: Vector3, frame: TrackFrame, radius: number) {
  return Array.from({ length: TUBE_SIDES }, (_, index) => {
    const angle = (index / TUBE_SIDES) * Math.PI * 2
    return centre
      .clone()
      .addScaledVector(frame.side, Math.cos(angle) * radius)
      .addScaledVector(frame.up, Math.sin(angle) * radius)
  })
}

function addClosedTube(soup: TriangleSoup, sideways: number, upwards: number, radius: number, color: Color) {
  const frameCount = Math.ceil(TRACK_LENGTH / SWEEP_SPACING)
  const frames = Array.from({ length: frameCount }, (_, index) => trackFrameAt((index * TRACK_LENGTH) / frameCount))
  const centres = frames.map((frame) => offsetPoint(frame, sideways, upwards))
  const rings = frames.map((frame, index) => ringAround(centres[index], frame, radius))
  rings.forEach((ring, index) => {
    const nextRing = rings[(index + 1) % rings.length]
    const middle = centres[index]
      .clone()
      .add(centres[(index + 1) % centres.length])
      .multiplyScalar(0.5)
    ring.forEach((corner, side) => {
      const nextSide = (side + 1) % TUBE_SIDES
      const facing = corner.clone().add(nextRing[nextSide]).multiplyScalar(0.5).sub(middle)
      soup.addFacingTriangle(corner, ring[nextSide], nextRing[nextSide], facing, color)
      soup.addFacingTriangle(corner, nextRing[nextSide], nextRing[side], facing, color)
    })
  })
}

function addOrientedBox(soup: TriangleSoup, centre: Vector3, axes: [Vector3, Vector3, Vector3], color: Color) {
  const corner = (signs: [number, number, number]) =>
    centre.clone().addScaledVector(axes[0], signs[0]).addScaledVector(axes[1], signs[1]).addScaledVector(axes[2], signs[2])
  for (const [axisIndex, sign] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
  ] as const) {
    const otherAxes = [0, 1, 2].filter((index) => index !== axisIndex)
    const cornerSigns = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([first, second]) => {
      const signs: [number, number, number] = [0, 0, 0]
      signs[axisIndex] = sign
      signs[otherAxes[0]] = first
      signs[otherAxes[1]] = second
      return corner(signs)
    })
    const facing = axes[axisIndex].clone().multiplyScalar(sign)
    soup.addFacingTriangle(cornerSigns[0], cornerSigns[1], cornerSigns[2], facing, color)
    soup.addFacingTriangle(cornerSigns[0], cornerSigns[2], cornerSigns[3], facing, color)
  }
}

function addTies(soup: TriangleSoup) {
  for (let distance = 0; distance < TRACK_LENGTH; distance += TIE_SPACING) {
    const frame = trackFrameAt(distance)
    const centre = offsetPoint(frame, 0, -SPINE_DROP / 2)
    addOrientedBox(
      soup,
      centre,
      [frame.forward.clone().multiplyScalar(0.018), frame.up.clone().multiplyScalar(SPINE_DROP / 2 + 0.01), frame.side.clone().multiplyScalar(RAIL_HALF_GAUGE)],
      COLORS.tie,
    )
  }
}

function hasTrackBelow(pose: TrackPose, distance: number) {
  return trackPosesEvery(0.1).some(({ pose: other, distance: otherDistance }) => {
    const arcGap = Math.abs(otherDistance - distance)
    if (Math.min(arcGap, TRACK_LENGTH - arcGap) < 1) return false
    const planGap = Math.hypot(other.point[0] - pose.point[0], other.point[1] - pose.point[1])
    return planGap < SUPPORT_TRACK_CLEARANCE && other.height < pose.height
  })
}

function isInsideApple(distance: number) {
  const gap = Math.abs(distance - APPLE_DISTANCE)
  return Math.min(gap, TRACK_LENGTH - gap) < 0.9
}

function addSupports(soup: TriangleSoup) {
  for (let distance = 0; distance < TRACK_LENGTH; distance += SUPPORT_SPACING) {
    const pose = trackPoseAt(distance)
    if (pose.height < SUPPORT_MINIMUM_HEIGHT || hasTrackBelow(pose, distance) || isInsideApple(distance)) continue
    prism(soup, frameAt(pose.point, SUPPORT_HALF_SIZE, SUPPORT_HALF_SIZE), 0, pose.height - SPINE_DROP, COLORS.support, COLORS.support)
  }
}

function addApple(parts: PocketParts) {
  const pose = trackPoseAt(APPLE_DISTANCE)
  const profile = [
    { radius: 0.2, height: 0 },
    { radius: 0.62, height: 0.12 },
    { radius: 0.82, height: 0.42 },
    { radius: 0.84, height: 0.72 },
    { radius: 0.72, height: 1.02 },
    { radius: 0.42, height: 1.2 },
    { radius: 0.12, height: 1.14 },
    { radius: 0, height: 1.1 },
  ].map((step) => ({ radius: step.radius * APPLE_SCALE, height: step.height * APPLE_SCALE }))
  lathe(parts.structure, pose.point, profile, APPLE_SIDES, COLORS.apple)
  prism(parts.structure, frameAt(pose.point, 0.04, 0.04, 20), 1.1 * APPLE_SCALE, 1.38 * APPLE_SCALE, COLORS.stem, COLORS.stem)
  const leafTip: UnitPoint = [pose.point[0] + ALONG[0] * 0.3, pose.point[1] + ALONG[1] * 0.3]
  parts.structure.addTriangle(
    surfacePoint(pose.point, 1.3 * APPLE_SCALE),
    surfacePoint(leafTip, 1.42 * APPLE_SCALE),
    surfacePoint([pose.point[0] + OUTWARD[0] * 0.12, pose.point[1] + OUTWARD[1] * 0.12], 1.36 * APPLE_SCALE),
    COLORS.leaf,
  )
  for (const direction of [-1, 1]) addTunnelMouth(parts.details, direction)
}

function addTunnelMouth(soup: TriangleSoup, direction: number) {
  const frame = trackFrameAt(APPLE_DISTANCE)
  const facing = frame.forward.clone().multiplyScalar(direction)
  const centre = frame.centre
    .clone()
    .addScaledVector(facing, 0.86 * APPLE_SCALE)
    .addScaledVector(frame.up, 0.06)
  const rim = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2
    return centre
      .clone()
      .addScaledVector(frame.side, Math.cos(angle) * TUNNEL_MOUTH_RADIUS)
      .addScaledVector(frame.up, Math.sin(angle) * TUNNEL_MOUTH_RADIUS)
  })
  rim.forEach((corner, index) => soup.addFacingTriangle(centre, corner, rim[(index + 1) % rim.length], facing, COLORS.tunnel))
}

function platformSide(frame: TrackFrame) {
  const plaza = surfacePoint([0, 0], 0)
  const towardPlaza = plaza.sub(frame.centre)
  return frame.side.dot(towardPlaza) > 0 ? 1 : -1
}

export function stationPlatformPoint(distance: number, outwards = PLATFORM_OFFSET) {
  const frame = trackFrameAt(distance)
  return frame.centre.clone().addScaledVector(frame.side, platformSide(frame) * outwards)
}

function addStation(parts: PocketParts) {
  const start = STATION_STOP_DISTANCE - STATION_TRAIN_LENGTH - 0.2
  for (let distance = start; distance < STATION_STOP_DISTANCE + 0.25; distance += 0.2) {
    const frame = trackFrameAt(distance)
    const sideSign = platformSide(frame)
    const deckCentre = frame.centre.clone().addScaledVector(frame.side, sideSign * PLATFORM_OFFSET)
    const deckTop = deckCentre
      .clone()
      .normalize()
      .multiplyScalar(LAND_TOP_RADIUS + PLATFORM_HEIGHT / 2)
    addOrientedBox(
      parts.structure,
      deckTop,
      [
        frame.forward.clone().multiplyScalar(0.11),
        deckTop
          .clone()
          .normalize()
          .multiplyScalar(PLATFORM_HEIGHT / 2),
        frame.side.clone().multiplyScalar(PLATFORM_HALF_WIDTH),
      ],
      COLORS.platform,
    )
  }
  addCanopy(parts, start)
}

function addCanopy(parts: PocketParts, start: number) {
  const postDistances = [start + 0.1, (start + STATION_STOP_DISTANCE) / 2, STATION_STOP_DISTANCE + 0.1]
  for (const distance of postDistances) {
    const post = stationPlatformPoint(distance, PLATFORM_OFFSET + PLATFORM_HALF_WIDTH - 0.06)
    const footing = post.clone().normalize().multiplyScalar(LAND_TOP_RADIUS)
    const up = footing.clone().normalize()
    addOrientedBox(
      parts.structure,
      footing.clone().addScaledVector(up, CANOPY_HEIGHT / 2),
      [
        new Vector3()
          .crossVectors(up, new Vector3(0, 0, 1))
          .normalize()
          .multiplyScalar(0.035),
        up.clone().multiplyScalar(CANOPY_HEIGHT / 2),
        new Vector3()
          .crossVectors(up, new Vector3(1, 0, 0))
          .normalize()
          .multiplyScalar(0.035),
      ],
      COLORS.post,
    )
  }
  for (let distance = start; distance < STATION_STOP_DISTANCE + 0.25; distance += 0.2) {
    const frame = trackFrameAt(distance)
    const sideSign = platformSide(frame)
    const roofCentre = frame.centre.clone().addScaledVector(frame.side, sideSign * 0.3)
    const lifted = roofCentre
      .clone()
      .normalize()
      .multiplyScalar(LAND_TOP_RADIUS + CANOPY_HEIGHT)
    addOrientedBox(
      parts.structure,
      lifted,
      [frame.forward.clone().multiplyScalar(0.11), lifted.clone().normalize().multiplyScalar(0.035), frame.side.clone().multiplyScalar(0.62)],
      COLORS.canopy,
    )
    addOrientedBox(
      parts.structure,
      lifted
        .clone()
        .addScaledVector(lifted.clone().normalize(), -0.06)
        .addScaledVector(frame.side, sideSign * 0.6),
      [frame.forward.clone().multiplyScalar(0.11), lifted.clone().normalize().multiplyScalar(0.03), frame.side.clone().multiplyScalar(0.03)],
      COLORS.canopyTrim,
    )
  }
}

function addNameBoard(parts: PocketParts) {
  const middle = trackPoseAt(STATION_STOP_DISTANCE - STATION_TRAIN_LENGTH / 2).point
  const centre: UnitPoint = [middle[0] - OUTWARD[0] * NAME_BOARD_SIDE_OFFSET, middle[1] - OUTWARD[1] * NAME_BOARD_SIDE_OFFSET]
  const space = localSpace(centre, (Math.atan2(ALONG[1], ALONG[0]) * 180) / Math.PI)
  const board = { along: 0, across: 0, halfLength: NAME_BOARD_HALF_LENGTH, halfWidth: 0.04 }
  box(parts.structure, space, { ...board, bottom: CANOPY_HEIGHT + 0.03, top: CANOPY_HEIGHT + NAME_BOARD_RISE }, COLORS.nameBoard, COLORS.canopyTrim)
  addFaceLabel(parts.labels, space, {
    text: 'Äppelmasken',
    along: 0,
    across: board.halfWidth + 0.002,
    height: CANOPY_HEIGHT + 0.03 + NAME_BOARD_RISE / 2,
    faceAlong: 0,
    faceAcross: 1,
    width: NAME_BOARD_HALF_LENGTH * 1.8,
    style: 'board',
  })
}

function fencePoint(segment: number): UnitPoint {
  const angle = (segment / FENCE_SEGMENTS) * Math.PI * 2
  const along = Math.cos(angle) * FENCE_ALONG_RADIUS
  const outward = Math.sin(angle) * FENCE_OUTWARD_RADIUS
  return [COASTER_CENTRE[0] + ALONG[0] * along + OUTWARD[0] * outward, COASTER_CENTRE[1] + ALONG[1] * along + OUTWARD[1] * outward]
}

function addEnclosure(parts: PocketParts) {
  const [gapStart, gapEnd] = FENCE_GAP_SEGMENTS
  const afterGap = Array.from({ length: FENCE_SEGMENTS - gapEnd + gapStart }, (_, index) => fencePoint(gapEnd + 1 + index))
  addFence(parts.structure, afterGap, 'picket')
}

export function addRollerCoaster(parts: PocketParts) {
  asEntity('ride', () => {
    addClosedTube(parts.structure, RAIL_HALF_GAUGE, 0, RAIL_RADIUS, COLORS.rail)
    addClosedTube(parts.structure, -RAIL_HALF_GAUGE, 0, RAIL_RADIUS, COLORS.rail)
    addClosedTube(parts.structure, 0, -SPINE_DROP, SPINE_RADIUS, COLORS.spine)
    addTies(parts.structure)
    addSupports(parts.structure)
  })
  asEntity('tunnel', () => addApple(parts))
  asEntity('building', () => {
    addStation(parts)
    addNameBoard(parts)
  })
  addEnclosure(parts)
}
