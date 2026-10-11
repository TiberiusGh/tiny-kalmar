import { WebSocketServer, WebSocket } from 'ws'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  EMOTE_ID_LIMIT,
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

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
}

function getMimeType(filePath: string): string {
  const extension = filePath.match(/\.[^.]+$/)?.[0] ?? ''
  return MIME_TYPES[extension] ?? 'application/octet-stream'
}

function serveStaticFile(filePath: string, response: any) {
  if (filePath.includes('..')) {
    response.writeHead(400, { 'Content-Type': 'text/plain' })
    response.end('Bad request')
    return
  }

  try {
    const content = readFileSync(filePath)
    const contentType = getMimeType(filePath)
    const isAsset = filePath.includes('/assets/')
    const cacheControl = isAsset ? 'public, max-age=31536000, immutable' : 'no-cache'
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheControl })
    response.end(content)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' })
    response.end('Not found')
  }
}
const MIN_EMOTE_INTERVAL_MILLISECONDS = 350
const RATE_WINDOW_MILLISECONDS = 1000
const MAX_MESSAGES_PER_WINDOW = 80
const MAX_TEXT_MESSAGE_BYTES = 256
const PEER_ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

interface Client {
  id: string
  socket: WebSocket
  roomName: string | null
  state: PeerState
  lastEmoteMilliseconds: number
  windowStartMilliseconds: number
  messagesInWindow: number
}

const clients = new Map<string, Client>()
const rooms = new Map<string, Set<Client>>()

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
  console.log(`+ ${client.id} joined ${roomName} (${room.size}/${ROOM_CAPACITY})`)
}

function leaveRoom(client: Client) {
  if (client.roomName === null) return
  const room = rooms.get(client.roomName)
  if (!room) return
  room.delete(client)
  for (const member of room) sendJson(member.socket, { leave: client.id })
  console.log(`- ${client.id} left ${client.roomName} (${room.size}/${ROOM_CAPACITY})`)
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

function acceptConnection(socket: WebSocket) {
  const client: Client = {
    id: uniquePeerId(),
    socket,
    roomName: null,
    state: {},
    lastEmoteMilliseconds: 0,
    windowStartMilliseconds: Date.now(),
    messagesInWindow: 0,
  }
  clients.set(client.id, client)
  sendJson(socket, { id: client.id })

  socket.on('message', (data, isBinary) => {
    if (!isWithinRateLimit(client)) return
    if (isBinary) {
      handleBinaryMessage(client, toBytes(data))
      return
    }
    handleTextMessage(client, data.toString())
  })

  socket.on('close', () => {
    leaveRoom(client)
    clients.delete(client.id)
  })

  socket.on('error', () => socket.terminate())
}

const httpServer = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host}`)
  let filePath = join(STATIC_DIRECTORY, url.pathname)

  if (url.pathname === '/' || url.pathname === '') {
    filePath = join(STATIC_DIRECTORY, 'index.html')
  } else if (!url.pathname.includes('.')) {
    filePath = join(STATIC_DIRECTORY, 'index.html')
  }

  serveStaticFile(filePath, response)
})

const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: MAX_FRAME_BYTES })
wss.on('connection', acceptConnection)

httpServer.listen(PORT, HOST, () => {
  console.log(`relay listening on ${HOST}:${PORT}`)
})
