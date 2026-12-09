import { WebSocketServer, WebSocket } from 'ws'
import { createServer, type IncomingMessage } from 'node:http'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStaticFileHandler } from './staticFiles.ts'
import {
  EMOTE_ID_LIMIT,
  HIDDEN_TAB_CLOSE_CODE,
  MAX_FRAME_BYTES,
  PEER_ID_LENGTH,
  ROOM_CAPACITY,
  ROOM_PREFIX,
  decodeState,
  encodeState,
  mergeState,
  withPeerId,
  type PeerState,
} from '../src/network/protocol.ts'

const PORT = Number(process.env.PORT ?? 3005)
const HOST = process.env.HOST ?? '0.0.0.0'
const STATIC_DIRECTORY = process.env.STATIC_DIRECTORY ?? join(dirname(fileURLToPath(import.meta.url)), '../dist')
const CLIENT_ADDRESS_HEADER = process.env.CLIENT_ADDRESS_HEADER?.toLowerCase() ?? null

const MIN_EMOTE_INTERVAL_MILLISECONDS = 350
const RATE_WINDOW_MILLISECONDS = 1000
const MAX_MESSAGES_PER_WINDOW = 80
const MAX_TEXT_MESSAGE_BYTES = 256
const MAX_CONNECTIONS = 600
const MAX_CONNECTIONS_PER_ADDRESS = 30
const HEARTBEAT_INTERVAL_MILLISECONDS = 30_000
const TRY_AGAIN_LATER_CLOSE_CODE = 1013
const PEER_ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

const CLOSE_REASONS: Record<number, string> = {
  1000: 'closed the connection',
  1001: 'closed the page',
  1005: 'closed the connection',
  1006: 'lost the connection',
  [HIDDEN_TAB_CLOSE_CODE]: 'left the tab in the background',
}

interface Client {
  id: string
  socket: WebSocket
  address: string | null
  connectedMilliseconds: number
  roomName: string | null
  state: PeerState
  lastEmoteMilliseconds: number
  windowStartMilliseconds: number
  messagesInWindow: number
  awaitingPong: boolean
  closeReason: string | null
}

const clients = new Map<string, Client>()
const rooms = new Map<string, Set<Client>>()
const connectionsByAddress = new Map<string, number>()

function log(message: string) {
  console.log(`${new Date().toISOString()} ${message}`)
}

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.round(milliseconds / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}m${seconds}s`
}

function closeReasonOf(code: number) {
  return CLOSE_REASONS[code] ?? `closed with code ${code}`
}

function randomPeerId() {
  let peerId = ''
  for (let index = 0; index < PEER_ID_LENGTH; index++) {
    peerId += PEER_ID_ALPHABET[Math.floor(Math.random() * PEER_ID_ALPHABET.length)]
  }
  return peerId
}

function uniquePeerId() {
  let peerId = randomPeerId()
  while (clients.has(peerId)) peerId = randomPeerId()
  return peerId
}

function clientAddress(request: IncomingMessage) {
  if (CLIENT_ADDRESS_HEADER === null) return null
  const header = request.headers[CLIENT_ADDRESS_HEADER]
  if (typeof header !== 'string' || header === '') return null
  return header
}

function connectionCountFrom(address: string) {
  return connectionsByAddress.get(address) ?? 0
}

function refusalReason(address: string | null) {
  if (clients.size >= MAX_CONNECTIONS) return 'server full'
  if (address !== null && connectionCountFrom(address) >= MAX_CONNECTIONS_PER_ADDRESS) return 'too many connections from one address'
  return null
}

function countConnectionFrom(address: string | null) {
  if (address === null) return
  connectionsByAddress.set(address, connectionCountFrom(address) + 1)
}

function forgetConnectionFrom(address: string | null) {
  if (address === null) return
  const remaining = connectionCountFrom(address) - 1
  if (remaining > 0) connectionsByAddress.set(address, remaining)
  else connectionsByAddress.delete(address)
}

function sendJson(socket: WebSocket, payload: object) {
  if (socket.readyState !== WebSocket.OPEN) return
  socket.send(JSON.stringify(payload))
}

function sendBinary(socket: WebSocket, bytes: Uint8Array) {
  if (socket.readyState !== WebSocket.OPEN) return
  socket.send(bytes)
}

function assignRoomName() {
  for (let roomNumber = 1; ; roomNumber++) {
    const roomName = `${ROOM_PREFIX}-${roomNumber}`
    const room = rooms.get(roomName)
    if (!room || room.size < ROOM_CAPACITY) return roomName
  }
}

function isWithinRateLimit(client: Client) {
  const now = Date.now()
  if (now - client.windowStartMilliseconds > RATE_WINDOW_MILLISECONDS) {
    client.windowStartMilliseconds = now
    client.messagesInWindow = 0
  }
  client.messagesInWindow += 1
  return client.messagesInWindow <= MAX_MESSAGES_PER_WINDOW
}

function joinRoom(client: Client) {
  const roomName = assignRoomName()
  const room = rooms.get(roomName) ?? new Set<Client>()
  rooms.set(roomName, room)

  client.roomName = roomName
  sendJson(client.socket, { r: roomName })
  for (const member of room) {
    if (member.state.position === undefined) continue
    sendBinary(client.socket, withPeerId(member.id, encodeState(member.state)))
  }
  room.add(client)
  log(`+ ${client.id} joined ${roomName} (${room.size}/${ROOM_CAPACITY})`)
}

function leaveRoom(client: Client, reason: string) {
  if (client.roomName === null) return
  const room = rooms.get(client.roomName)
  if (!room) return
  room.delete(client)
  for (const member of room) sendJson(member.socket, { leave: client.id })
  const sessionLength = formatDuration(Date.now() - client.connectedMilliseconds)
  log(`- ${client.id} left ${client.roomName} (${room.size}/${ROOM_CAPACITY}) after ${sessionLength}, ${reason}`)
  if (room.size === 0) rooms.delete(client.roomName)
}

function parseJsonObject(text: string) {
  try {
    const parsed: unknown = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

function isRoomRequest(message: Record<string, unknown>) {
  const request = message.r
  return Array.isArray(request) && request[0] === ROOM_PREFIX
}

function handleTextMessage(client: Client, text: string) {
  if (text.length > MAX_TEXT_MESSAGE_BYTES) return
  const message = parseJsonObject(text)
  if (!message) return

  if (typeof message.ping === 'number') {
    sendJson(client.socket, { PONG: message.ping, t: Date.now() })
    return
  }
  if (client.roomName === null && isRoomRequest(message)) joinRoom(client)
}

function isAcceptableEmote(client: Client, state: PeerState) {
  if (state.emote === undefined) return true
  if (state.emote >= EMOTE_ID_LIMIT) return false
  const now = Date.now()
  if (now - client.lastEmoteMilliseconds < MIN_EMOTE_INTERVAL_MILLISECONDS) return false
  client.lastEmoteMilliseconds = now
  return true
}

function withoutEmote(state: PeerState): PeerState {
  return { ...state, emote: undefined }
}

function hasValidOutfit(state: PeerState) {
  if (state.outfitJson === undefined) return true
  return parseJsonObject(state.outfitJson) !== null
}

function handleBinaryMessage(client: Client, bytes: Uint8Array) {
  if (client.roomName === null) return
  if (bytes.length > MAX_FRAME_BYTES) return
  const state = decodeState(bytes)
  if (!state) return
  if (!hasValidOutfit(state)) return

  const relayedState = isAcceptableEmote(client, state) ? state : withoutEmote(state)
  if (Object.values(relayedState).every((field) => field === undefined)) return
  client.state = mergeState(client.state, relayedState)

  const frame = withPeerId(client.id, encodeState(relayedState))
  const room = rooms.get(client.roomName)
  if (!room) return
  for (const member of room) {
    if (member !== client) sendBinary(member.socket, frame)
  }
}

function toBytes(data: Buffer | ArrayBuffer | Buffer[]) {
  if (Array.isArray(data)) return new Uint8Array(Buffer.concat(data))
  return new Uint8Array(data)
}

function acceptConnection(socket: WebSocket, request: IncomingMessage) {
  const address = clientAddress(request)
  const refusal = refusalReason(address)
  if (refusal !== null) {
    log(`! refused a connection: ${refusal}`)
    socket.close(TRY_AGAIN_LATER_CLOSE_CODE, refusal)
    return
  }

  const now = Date.now()
  const client: Client = {
    id: uniquePeerId(),
    socket,
    address,
    connectedMilliseconds: now,
    roomName: null,
    state: {},
    lastEmoteMilliseconds: 0,
    windowStartMilliseconds: now,
    messagesInWindow: 0,
    awaitingPong: false,
    closeReason: null,
  }
  clients.set(client.id, client)
  countConnectionFrom(address)
  sendJson(socket, { id: client.id })

  socket.on('message', (data, isBinary) => {
    if (!isWithinRateLimit(client)) return
    if (isBinary) {
      handleBinaryMessage(client, toBytes(data))
      return
    }
    handleTextMessage(client, data.toString())
  })

  socket.on('pong', () => {
    client.awaitingPong = false
  })

  socket.on('close', (code) => {
    leaveRoom(client, client.closeReason ?? closeReasonOf(code))
    clients.delete(client.id)
    forgetConnectionFrom(address)
  })

  socket.on('error', () => socket.terminate())
}

function dropUnresponsiveClients() {
  for (const client of clients.values()) {
    if (client.awaitingPong) {
      client.closeReason = 'stopped responding'
      client.socket.terminate()
      continue
    }
    client.awaitingPong = true
    client.socket.ping()
  }
}

const httpServer = createServer(createStaticFileHandler(STATIC_DIRECTORY))
const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: MAX_FRAME_BYTES })
wss.on('connection', acceptConnection)
setInterval(dropUnresponsiveClients, HEARTBEAT_INTERVAL_MILLISECONDS)

httpServer.listen(PORT, HOST, () => {
  log(`relay listening on ${HOST}:${PORT}`)
})
