export type Vector3Tuple = [number, number, number]
export type QuaternionTuple = [number, number, number, number]

export const MEDIUM_GROUND = 0
export const MEDIUM_AIR = 1

export const ROOM_PREFIX = 'tiny-planet'
export const ROOM_CAPACITY = 15
export const PEER_ID_LENGTH = 4
export const HIDDEN_TAB_CLOSE_CODE = 4000
export const EMOTE_COUNT = 5
export const GESTURE_COUNT = 5
export const ACTIVITY_NAMES = ['sit', 'stand', 'bell', 'rowing', 'stopRowing', 'dessiToOland', 'dessiToKalmar'] as const
export type ActivityName = (typeof ACTIVITY_NAMES)[number]
export const EMOTE_ID_LIMIT = EMOTE_COUNT + GESTURE_COUNT + ACTIVITY_NAMES.length
export const MAX_OUTFIT_BYTES = 1024
export const MAX_FRAME_BYTES = 1 + 12 + 8 + 1 + 2 + MAX_OUTFIT_BYTES + 1

export interface PeerState {
  position?: Vector3Tuple
  rotation?: QuaternionTuple
  medium?: number
  outfitJson?: string
  emote?: number
}

const POSITION_BIT = 1 << 0
const ROTATION_BIT = 1 << 1
const MEDIUM_BIT = 1 << 2
const OUTFIT_BIT = 1 << 3
const EMOTE_BIT = 1 << 4
const KNOWN_BITS = POSITION_BIT | ROTATION_BIT | MEDIUM_BIT | OUTFIT_BIT | EMOTE_BIT

const MAX_COORDINATE = 1000
const QUATERNION_SCALE = 32767

const textEncoder = new TextEncoder()
const strictTextDecoder = new TextDecoder('utf-8', { fatal: true })

export function activityEmoteId(activity: ActivityName) {
  return EMOTE_COUNT + GESTURE_COUNT + ACTIVITY_NAMES.indexOf(activity)
}

export function activityOfEmoteId(emoteId: number): ActivityName | undefined {
  return ACTIVITY_NAMES[emoteId - EMOTE_COUNT - GESTURE_COUNT]
}

export function roundToHundredths(value: number) {
  return Math.round(value * 100) / 100
}

export function encodeState(state: PeerState) {
  const outfitBytes = state.outfitJson === undefined ? null : textEncoder.encode(state.outfitJson)

  let mask = 0
  let byteLength = 1
  if (state.position) {
    mask |= POSITION_BIT
    byteLength += 12
  }
  if (state.rotation) {
    mask |= ROTATION_BIT
    byteLength += 8
  }
  if (state.medium !== undefined) {
    mask |= MEDIUM_BIT
    byteLength += 1
  }
  if (outfitBytes) {
    mask |= OUTFIT_BIT
    byteLength += 2 + outfitBytes.length
  }
  if (state.emote !== undefined) {
    mask |= EMOTE_BIT
    byteLength += 1
  }

  const bytes = new Uint8Array(byteLength)
  const view = new DataView(bytes.buffer)
  let offset = 0
  view.setUint8(offset, mask)
  offset += 1

  if (state.position) {
    for (const coordinate of state.position) {
      view.setFloat32(offset, coordinate, true)
      offset += 4
    }
  }
  if (state.rotation) {
    for (const component of state.rotation) {
      view.setInt16(offset, Math.round(component * QUATERNION_SCALE), true)
      offset += 2
    }
  }
  if (state.medium !== undefined) {
    view.setUint8(offset, state.medium)
    offset += 1
  }
  if (outfitBytes) {
    view.setUint16(offset, outfitBytes.length, true)
    offset += 2
    bytes.set(outfitBytes, offset)
    offset += outfitBytes.length
  }
  if (state.emote !== undefined) {
    view.setUint8(offset, state.emote)
  }
  return bytes
}

export function decodeState(bytes: Uint8Array): PeerState | null {
  if (bytes.length < 2 || bytes.length > MAX_FRAME_BYTES) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const mask = view.getUint8(0)
  if ((mask & ~KNOWN_BITS) !== 0) return null

  const state: PeerState = {}
  let offset = 1
  const remaining = () => bytes.length - offset

  if (mask & POSITION_BIT) {
    if (remaining() < 12) return null
    const position: Vector3Tuple = [0, 0, 0]
    for (let axis = 0; axis < 3; axis++) {
      const coordinate = view.getFloat32(offset, true)
      if (!Number.isFinite(coordinate) || Math.abs(coordinate) > MAX_COORDINATE) return null
      position[axis] = coordinate
      offset += 4
    }
    state.position = position
  }

  if (mask & ROTATION_BIT) {
    if (remaining() < 8) return null
    const rotation: QuaternionTuple = [0, 0, 0, 0]
    for (let component = 0; component < 4; component++) {
      rotation[component] = view.getInt16(offset, true) / QUATERNION_SCALE
      offset += 2
    }
    state.rotation = rotation
  }

  if (mask & MEDIUM_BIT) {
    if (remaining() < 1) return null
    const medium = view.getUint8(offset)
    if (medium !== MEDIUM_GROUND && medium !== MEDIUM_AIR) return null
    state.medium = medium
    offset += 1
  }

  if (mask & OUTFIT_BIT) {
    if (remaining() < 2) return null
    const outfitLength = view.getUint16(offset, true)
    offset += 2
    if (outfitLength > MAX_OUTFIT_BYTES || remaining() < outfitLength) return null
    try {
      state.outfitJson = strictTextDecoder.decode(bytes.subarray(offset, offset + outfitLength))
    } catch {
      return null
    }
    offset += outfitLength
  }

  if (mask & EMOTE_BIT) {
    if (remaining() < 1) return null
    const emote = view.getUint8(offset)
    if (emote >= EMOTE_ID_LIMIT) return null
    state.emote = emote
    offset += 1
  }

  if (remaining() !== 0) return null
  return state
}

export function withPeerId(peerId: string, payload: Uint8Array) {
  const frame = new Uint8Array(PEER_ID_LENGTH + payload.length)
  for (let index = 0; index < PEER_ID_LENGTH; index++) {
    frame[index] = peerId.charCodeAt(index)
  }
  frame.set(payload, PEER_ID_LENGTH)
  return frame
}

export function splitPeerId(frame: Uint8Array) {
  if (frame.length <= PEER_ID_LENGTH) return null
  const peerId = String.fromCharCode(...frame.subarray(0, PEER_ID_LENGTH))
  return { peerId, payload: frame.subarray(PEER_ID_LENGTH) }
}

export function mergeState(base: PeerState, update: PeerState): PeerState {
  return {
    position: update.position ?? base.position,
    rotation: update.rotation ?? base.rotation,
    medium: update.medium ?? base.medium,
    outfitJson: update.outfitJson ?? base.outfitJson,
  }
}
