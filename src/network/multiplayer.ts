import { GESTURE_NAMES } from '../character/avatarGestures'
import { CanvasTexture, Group, Quaternion, Scene, Sprite, SpriteMaterial, Vector3 } from 'three'
import type { Avatar } from '../character/avatar'
import { parseOutfitJson, type Outfit } from '../character/outfit'
import type { CharacterState } from '../character/controller'
import { t } from '../i18n'
import {
  EMOTE_COUNT,
  HIDDEN_TAB_CLOSE_CODE,
  activityEmoteId,
  activityOfEmoteId,
  MEDIUM_AIR,
  MEDIUM_GROUND,
  ROOM_PREFIX,
  decodeState,
  encodeState,
  mergeState,
  roundToHundredths,
  splitPeerId,
  type ActivityName,
  type PeerState,
} from './protocol.ts'

const MAX_REMOTE_PEERS = 14
const RELAY_INTERVAL_MILLISECONDS = 35
const PING_INTERVAL_MILLISECONDS = 20000
const RECONNECT_DELAY_MILLISECONDS = 1000
const POSITION_SMOOTHING = 0.4
const SPEED_SMOOTHING = 0.125
const SNAP_DISTANCE = 10
const SPAWN_SECONDS = 0.25
const DESPAWN_SECONDS = 0.15
export const EMOTE_EMOJIS = ['👋', '❤️', '😂', '⭐', '📦']
const EMOTE_SECONDS = 2
const EMOTE_POP_SECONDS = 0.25
const EMOTE_FADE_SECONDS = 0.4
const EMOTE_HEIGHT = 1.5
const EMOTE_FLOAT_DISTANCE = 0.3
const EMOTE_SIZE = 0.6
const EMOTE_VISIBLE_DISTANCE = 20
const MIN_EMOTE_INTERVAL_MILLISECONDS = 350
const HIDDEN_DISCONNECT_MILLISECONDS = 120_000
const ONLINE_PILL_STYLE_ID = 'tp-online-pill-styles'
const ONLINE_PILL_STYLES =
  '@media (max-width: 600px) { .tp-online-pill { font-size: 11px !important; padding: 4px 9px !important; } }'

interface ActiveEmote {
  sprite: Sprite
  ageSeconds: number
}

interface RemotePeer {
  id: string
  state: PeerState
  avatar: Avatar | null
  targetPosition: Vector3
  targetQuaternion: Quaternion
  smoothedSpeed: number
  inAir: boolean
  ageSeconds: number
  emote: ActiveEmote | null
}

interface LeavingPeer {
  avatar: Avatar
  remainingSeconds: number
  emote: ActiveEmote | null
}

const emojiTextures: CanvasTexture[] = []

function emojiTexture(emoteIndex: number) {
  const cached = emojiTextures[emoteIndex]
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')!
  context.font = '96px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(EMOTE_EMOJIS[emoteIndex], 64, 70)

  const texture = new CanvasTexture(canvas)
  emojiTextures[emoteIndex] = texture
  return texture
}

function easeOutBack(progress: number) {
  const overshoot = 1.70158
  const shifted = progress - 1
  return 1 + (overshoot + 1) * shifted ** 3 + overshoot * shifted ** 2
}

function attachEmote(parent: Group, emoteIndex: number): ActiveEmote {
  const material = new SpriteMaterial({
    map: emojiTexture(emoteIndex),
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  })
  const sprite = new Sprite(material)
  sprite.position.set(0, EMOTE_HEIGHT, 0)
  sprite.scale.setScalar(0.001)
  parent.add(sprite)
  return { sprite, ageSeconds: 0 }
}

function detachEmote(emote: ActiveEmote | null) {
  if (!emote) return
  emote.sprite.removeFromParent()
  emote.sprite.material.dispose()
}

function advanceEmote(emote: ActiveEmote | null, deltaSeconds: number) {
  if (!emote) return null
  emote.ageSeconds += deltaSeconds
  if (emote.ageSeconds >= EMOTE_SECONDS) {
    detachEmote(emote)
    return null
  }
  const popProgress = Math.min(emote.ageSeconds / EMOTE_POP_SECONDS, 1)
  emote.sprite.scale.setScalar(EMOTE_SIZE * easeOutBack(popProgress))
  emote.sprite.position.y = EMOTE_HEIGHT + EMOTE_FLOAT_DISTANCE * (emote.ageSeconds / EMOTE_SECONDS)
  emote.sprite.material.opacity = Math.min((EMOTE_SECONDS - emote.ageSeconds) / EMOTE_FADE_SECONDS, 1)
  return emote
}

function smoothingFactor(baseFactor: number, deltaSeconds: number) {
  return 1 - (1 - baseFactor) ** (deltaSeconds * 60)
}

function sameNumbers(first: number[] | undefined, second: number[] | undefined) {
  if (!first || !second) return first === second
  return first.every((value, index) => value === second[index])
}

function changedFields(current: PeerState, lastSent: PeerState) {
  const changes: PeerState = {}
  if (!sameNumbers(current.position, lastSent.position)) changes.position = current.position
  if (!sameNumbers(current.rotation, lastSent.rotation)) changes.rotation = current.rotation
  if (current.medium !== lastSent.medium) changes.medium = current.medium
  if (current.outfitJson !== lastSent.outfitJson) changes.outfitJson = current.outfitJson
  if (Object.keys(changes).length === 0) return null
  return changes
}

function ensureOnlinePillStyles() {
  if (document.getElementById(ONLINE_PILL_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = ONLINE_PILL_STYLE_ID
  style.textContent = ONLINE_PILL_STYLES
  document.head.appendChild(style)
}

function createStatusPill() {
  ensureOnlinePillStyles()
  const pill = document.createElement('div')
  pill.className = 'tp-online-pill'
  Object.assign(pill.style, {
    position: 'fixed',
    top: 'calc(12px + env(safe-area-inset-top))',
    right: 'calc(12px + env(safe-area-inset-right))',
    padding: '5px 13px',
    borderRadius: '999px',
    background: '#fffaf0',
    border: '3px solid #2b2a33',
    boxShadow: '0 3px 0 #2b2a33',
    font: "700 13px 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif",
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    zIndex: '10',
  })
  document.body.appendChild(pill)
  return pill
}

function playersLabel(playerCount: number) {
  if (playerCount === 1) return t('multiplayer.singlePlayer')
  return t('multiplayer.multiplePlayer', { count: playerCount })
}

export function createMultiplayer(options: {
  scene: Scene
  createAvatar: (outfit: Outfit) => Avatar
  serverUrl: string
  localAvatar: Avatar
  onRemoteBell?: (distanceToRinger: number) => void
  onRemoteDessi?: (towardsOland: boolean) => void
}) {
  const { scene, localAvatar } = options

  const peers = new Map<string, RemotePeer>()
  const leavingPeers: LeavingPeer[] = []
  const statusPill = createStatusPill()
  const previousPosition = new Vector3()
  const movement = new Vector3()
  const up = new Vector3()

  const localPosition = new Vector3()
  const localQuaternion = new Quaternion()
  let localInAir = false
  let localOutfitJson: string | null = null
  let localEmote: ActiveEmote | null = null
  let lastEmoteMilliseconds = 0

  let socket: WebSocket | null = null
  let isJoined = false
  let lastSent: PeerState = {}
  let relayTimer: number | null = null
  let pingTimer: number | null = null
  let reconnectTimer: number | null = null
  let hasLoggedOffline = false
  let isStarted = false
  let hiddenDisconnectTimer: number | null = null

  function updateStatus() {
    if (!isJoined) {
      statusPill.textContent = t('multiplayer.offline')
      statusPill.style.color = '#8a8f98'
      return
    }
    statusPill.textContent = `● ${t('multiplayer.online')} · ${playersLabel(peers.size + 1)}`
    statusPill.style.color = '#2f7d4a'
  }

  function sendText(payload: object) {
    if (socket?.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify(payload))
  }

  function sendBinary(bytes: Uint8Array<ArrayBuffer>) {
    if (socket?.readyState !== WebSocket.OPEN) return
    socket.send(bytes)
  }

  function localSnapshot(): PeerState | null {
    if (localOutfitJson === null) return null
    return {
      position: [localPosition.x, localPosition.y, localPosition.z].map(roundToHundredths) as PeerState['position'],
      rotation: [localQuaternion.x, localQuaternion.y, localQuaternion.z, localQuaternion.w].map(
        roundToHundredths,
      ) as PeerState['rotation'],
      medium: localInAir ? MEDIUM_AIR : MEDIUM_GROUND,
      outfitJson: localOutfitJson,
    }
  }

  function relayLocalState() {
    if (!isJoined) return
    const snapshot = localSnapshot()
    if (!snapshot) return
    const changes = changedFields(snapshot, lastSent)
    if (!changes) return
    sendBinary(encodeState(changes))
    lastSent = mergeState(lastSent, changes)
  }

  function startTimers() {
    relayTimer = window.setInterval(relayLocalState, RELAY_INTERVAL_MILLISECONDS)
    pingTimer = window.setInterval(() => sendText({ ping: Date.now() }), PING_INTERVAL_MILLISECONDS)
  }

  function stopTimers() {
    if (relayTimer !== null) window.clearInterval(relayTimer)
    if (pingTimer !== null) window.clearInterval(pingTimer)
    relayTimer = null
    pingTimer = null
  }

  function spawnAvatarIfReady(peer: RemotePeer) {
    if (peer.avatar) return
    if (!peer.state.position || peer.state.outfitJson === undefined) return
    const avatar = options.createAvatar(parseOutfitJson(peer.state.outfitJson))
    avatar.object.position.copy(peer.targetPosition)
    avatar.object.quaternion.copy(peer.targetQuaternion)
    avatar.object.scale.setScalar(0.001)
    scene.add(avatar.object)
    peer.avatar = avatar
  }

  function applyIncomingState(peer: RemotePeer, incoming: PeerState) {
    peer.state = mergeState(peer.state, incoming)
    if (incoming.position) peer.targetPosition.set(...incoming.position)
    if (incoming.rotation) peer.targetQuaternion.set(...incoming.rotation).normalize()
    if (incoming.medium !== undefined) peer.inAir = incoming.medium === MEDIUM_AIR

    if (!peer.avatar) {
      spawnAvatarIfReady(peer)
      return
    }
    if (incoming.outfitJson === undefined) return
    peer.avatar.setOutfit(parseOutfitJson(incoming.outfitJson))
  }

  function showRemoteEmote(peer: RemotePeer, emoteIndex: number) {
    if (!peer.avatar) return
    if (peer.avatar.object.position.distanceTo(localPosition) > EMOTE_VISIBLE_DISTANCE) return
    detachEmote(peer.emote)
    peer.emote = attachEmote(peer.avatar.object, emoteIndex)
  }

  function createPeer(peerId: string): RemotePeer {
    return {
      id: peerId,
      state: {},
      avatar: null,
      targetPosition: new Vector3(),
      targetQuaternion: new Quaternion(),
      smoothedSpeed: 0,
      inAir: false,
      ageSeconds: 0,
      emote: null,
    }
  }

  function receivePeerFrame(peerId: string, incoming: PeerState) {
    let peer = peers.get(peerId)
    if (!peer) {
      if (peers.size >= MAX_REMOTE_PEERS) return
      peer = createPeer(peerId)
      peers.set(peerId, peer)
      lastSent = {}
      updateStatus()
    }
    applyIncomingState(peer, incoming)
    if (incoming.emote === undefined) return
    if (incoming.emote < EMOTE_COUNT) showRemoteEmote(peer, incoming.emote)
    else if (incoming.emote < EMOTE_COUNT + GESTURE_NAMES.length) peer.avatar?.playGesture(GESTURE_NAMES[incoming.emote - EMOTE_COUNT])
    else showRemoteActivity(peer, activityOfEmoteId(incoming.emote)!)
  }

  function showRemoteActivity(peer: RemotePeer, activity: ActivityName) {
    if (!peer.avatar) return
    if (activity === 'sit') peer.avatar.setSeated(true)
    if (activity === 'stand') peer.avatar.setSeated(false)
    if (activity === 'rowing') peer.avatar.setRowing(true)
    if (activity === 'stopRowing') peer.avatar.setRowing(false)
    if (activity === 'dessiToOland') options.onRemoteDessi?.(true)
    if (activity === 'dessiToKalmar') options.onRemoteDessi?.(false)
    if (activity === 'bell') options.onRemoteBell?.(peer.avatar.object.position.distanceTo(localPosition))
  }

  function removePeer(peerId: string) {
    const peer = peers.get(peerId)
    if (!peer) return
    peers.delete(peerId)
    updateStatus()
    if (!peer.avatar) return
    leavingPeers.push({ avatar: peer.avatar, remainingSeconds: DESPAWN_SECONDS, emote: peer.emote })
  }

  function handleBinaryMessage(buffer: ArrayBuffer) {
    const frame = splitPeerId(new Uint8Array(buffer))
    if (!frame) return
    const incoming = decodeState(frame.payload)
    if (!incoming) return
    receivePeerFrame(frame.peerId, incoming)
  }

  function handleTextMessage(text: string) {
    let message: Record<string, unknown>
    try {
      message = JSON.parse(text)
    } catch {
      return
    }
    if (typeof message.id === 'string') {
      sendText({ r: [ROOM_PREFIX, ''] })
      return
    }
    if (typeof message.r === 'string') {
      isJoined = true
      lastSent = {}
      updateStatus()
      return
    }
    if (typeof message.leave === 'string') removePeer(message.leave)
  }

  function handleDisconnected() {
    stopTimers()
    isJoined = false
    for (const peerId of [...peers.keys()]) removePeer(peerId)
    updateStatus()
  }

  function scheduleReconnect() {
    if (reconnectTimer !== null || document.hidden) return
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null
      connect()
    }, RECONNECT_DELAY_MILLISECONDS)
  }

  function logOfflineOnce() {
    if (hasLoggedOffline) return
    hasLoggedOffline = true
    console.info(`[multiplayer] cannot reach ${options.serverUrl}, playing offline`)
  }

  function connect() {
    if (!isStarted || socket) return

    let openedSocket: WebSocket
    try {
      openedSocket = new WebSocket(options.serverUrl)
    } catch {
      logOfflineOnce()
      scheduleReconnect()
      return
    }
    openedSocket.binaryType = 'arraybuffer'
    socket = openedSocket

    openedSocket.addEventListener('open', () => {
      hasLoggedOffline = false
      startTimers()
    })
    openedSocket.addEventListener('message', (event) => {
      if (typeof event.data === 'string') handleTextMessage(event.data)
      else handleBinaryMessage(event.data)
    })
    openedSocket.addEventListener('close', () => {
      if (socket !== openedSocket) return
      socket = null
      logOfflineOnce()
      handleDisconnected()
      scheduleReconnect()
    })
  }

  function disconnectWhileHidden() {
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer)
    reconnectTimer = null
    const closingSocket = socket
    socket = null
    closingSocket?.close(HIDDEN_TAB_CLOSE_CODE, 'tab hidden')
    handleDisconnected()
  }

  function disconnectIfStillHiddenLater() {
    hiddenDisconnectTimer = window.setTimeout(() => {
      hiddenDisconnectTimer = null
      if (document.hidden) disconnectWhileHidden()
    }, HIDDEN_DISCONNECT_MILLISECONDS)
  }

  function cancelHiddenDisconnect() {
    if (hiddenDisconnectTimer !== null) window.clearTimeout(hiddenDisconnectTimer)
    hiddenDisconnectTimer = null
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return disconnectIfStillHiddenLater()
    cancelHiddenDisconnect()
    connect()
  })

  function updatePeer(peer: RemotePeer, deltaSeconds: number) {
    const avatar = peer.avatar
    if (!avatar) return

    const smoothing = smoothingFactor(POSITION_SMOOTHING, deltaSeconds)
    previousPosition.copy(avatar.object.position)
    const isSnapping = previousPosition.distanceTo(peer.targetPosition) > SNAP_DISTANCE
    if (isSnapping) {
      avatar.object.position.copy(peer.targetPosition)
      avatar.object.quaternion.copy(peer.targetQuaternion)
    } else {
      avatar.object.position.lerp(peer.targetPosition, smoothing)
      avatar.object.quaternion.slerp(peer.targetQuaternion, smoothing)
    }

    movement.subVectors(avatar.object.position, previousPosition)
    up.copy(avatar.object.position).normalize()
    movement.addScaledVector(up, -movement.dot(up))
    const rawSpeed = isSnapping ? 0 : movement.length() / deltaSeconds
    peer.smoothedSpeed += (rawSpeed - peer.smoothedSpeed) * smoothingFactor(SPEED_SMOOTHING, deltaSeconds)

    peer.ageSeconds += deltaSeconds
    avatar.object.scale.setScalar(Math.max(easeOutBack(Math.min(peer.ageSeconds / SPAWN_SECONDS, 1)), 0.001))
    avatar.update({ deltaSeconds, horizontalSpeed: peer.smoothedSpeed, inAir: peer.inAir })
    peer.emote = advanceEmote(peer.emote, deltaSeconds)
  }

  function updateLeavingPeers(deltaSeconds: number) {
    for (let index = leavingPeers.length - 1; index >= 0; index--) {
      const leaving = leavingPeers[index]
      leaving.remainingSeconds -= deltaSeconds
      if (leaving.remainingSeconds <= 0) {
        detachEmote(leaving.emote)
        scene.remove(leaving.avatar.object)
        leaving.avatar.dispose()
        leavingPeers.splice(index, 1)
        continue
      }
      leaving.avatar.object.scale.setScalar(Math.max(leaving.remainingSeconds / DESPAWN_SECONDS, 0.001))
    }
  }

  function update(frame: {
    deltaSeconds: number
    elapsedSeconds: number
    local: CharacterState & { outfit: Outfit }
  }) {
    localPosition.copy(frame.local.position)
    localQuaternion.copy(frame.local.quaternion)
    localInAir = frame.local.inAir
    localOutfitJson = JSON.stringify(frame.local.outfit)

    if (frame.deltaSeconds <= 0) return
    for (const peer of peers.values()) updatePeer(peer, frame.deltaSeconds)
    updateLeavingPeers(frame.deltaSeconds)
    localEmote = advanceEmote(localEmote, frame.deltaSeconds)
  }

  function emote(emoteIndex: number) {
    if (!Number.isInteger(emoteIndex) || emoteIndex < 0 || emoteIndex >= EMOTE_COUNT) return
    const now = performance.now()
    if (now - lastEmoteMilliseconds < MIN_EMOTE_INTERVAL_MILLISECONDS) return
    lastEmoteMilliseconds = now

    detachEmote(localEmote)
    localEmote = attachEmote(localAvatar.object, emoteIndex)
    if (isJoined) sendBinary(encodeState({ emote: emoteIndex }))
  }

  function gesture(gestureIndex: number) {
    if (!Number.isInteger(gestureIndex) || gestureIndex < 0 || gestureIndex >= GESTURE_NAMES.length) return
    const now = performance.now()
    if (now - lastEmoteMilliseconds < MIN_EMOTE_INTERVAL_MILLISECONDS) return
    lastEmoteMilliseconds = now

    localAvatar.playGesture(GESTURE_NAMES[gestureIndex])
    if (isJoined) sendBinary(encodeState({ emote: EMOTE_COUNT + gestureIndex }))
  }

  function announce(activity: ActivityName) {
    if (isJoined) sendBinary(encodeState({ emote: activityEmoteId(activity) }))
  }

  function start() {
    isStarted = true
    connect()
  }

  updateStatus()

  return { update, emote, gesture, announce, start }
}
