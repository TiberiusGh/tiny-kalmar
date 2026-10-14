import { spawn, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { WebSocket } from 'ws'
import { decodeState, EMOTE_COUNT, encodeState, MAX_FRAME_BYTES, ROOM_CAPACITY, ROOM_PREFIX, splitPeerId, type PeerState } from '../src/network/protocol'

const STARTUP_TIMEOUT_MS = 10000
const MESSAGE_TIMEOUT_MS = 2000
const QUIET_PERIOD_MS = 300
const FLOOD_MESSAGE_COUNT = 200
const MAXIMUM_RELAYED_PER_SECOND = 80

const POSITION: PeerState = { position: [1, 2, 3], rotation: [0, 0, 0, 1], medium: 0, outfitJson: '{"top":"top-tank"}' }

interface Received {
  text: Record<string, unknown>[]
  frames: { peerId: string; state: PeerState | null }[]
}

interface TestClient {
  socket: WebSocket
  id: string
  roomName: string
  received: Received
}

let relay: ChildProcess
let relayUrl = ''
const openClients: WebSocket[] = []

function freePort() {
  return new Promise<number>((resolve) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

function startRelay(port: number) {
  return new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn(process.execPath, ['server/relay.ts'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] })
    const timer = setTimeout(() => reject(new Error('relay did not start')), STARTUP_TIMEOUT_MS)
    child.stdout!.on('data', (chunk: Buffer) => {
      if (!chunk.toString().includes('relay listening')) return
      clearTimeout(timer)
      resolve(child)
    })
    child.on('exit', (code) => reject(new Error(`relay exited with ${code}`)))
  })
}

function waitFor<Value>(check: () => Value | undefined, description: string) {
  return new Promise<Value>((resolve, reject) => {
    const deadline = Date.now() + MESSAGE_TIMEOUT_MS
    const poll = () => {
      const value = check()
      if (value !== undefined) return resolve(value)
      if (Date.now() > deadline) return reject(new Error(`timed out waiting for ${description}`))
      setTimeout(poll, 10)
    }
    poll()
  })
}

function quietPeriod() {
  return new Promise((resolve) => setTimeout(resolve, QUIET_PERIOD_MS))
}

function connect() {
  const socket = new WebSocket(relayUrl)
  openClients.push(socket)
  const received: Received = { text: [], frames: [] }
  socket.on('message', (data, isBinary) => {
    if (!isBinary) return void received.text.push(JSON.parse(data.toString()))
    const frame = splitPeerId(new Uint8Array(data as Buffer))
    if (frame) received.frames.push({ peerId: frame.peerId, state: decodeState(frame.payload) })
  })
  return { socket, received }
}

function textField(received: Received, field: string) {
  const message = received.text.find((candidate) => typeof candidate[field] === 'string')
  return message ? String(message[field]) : undefined
}

async function joinedClient(): Promise<TestClient> {
  const { socket, received } = connect()
  const id = await waitFor(() => textField(received, 'id'), 'an id')
  socket.send(JSON.stringify({ r: [ROOM_PREFIX, ''] }))
  const roomName = await waitFor(() => textField(received, 'r'), 'a room')
  return { socket, id, roomName, received }
}

function framesFrom(client: TestClient, sender: TestClient) {
  return client.received.frames.filter((frame) => frame.peerId === sender.id)
}

beforeAll(async () => {
  const port = await freePort()
  relay = await startRelay(port)
  relayUrl = `ws://127.0.0.1:${port}/ws`
})

afterEach(async () => {
  for (const socket of openClients.splice(0)) socket.close()
  await quietPeriod()
})

afterAll(() => {
  relay.kill()
})

describe('relay', () => {
  test('gives each connection its own id and a room', async () => {
    const first = await joinedClient()
    const second = await joinedClient()
    expect(first.id).not.toBe(second.id)
    expect(first.roomName).toBe(`${ROOM_PREFIX}-1`)
    expect(second.roomName).toBe(first.roomName)
  })

  test('forwards a player state to the others in the room, tagged with the sender', async () => {
    const sender = await joinedClient()
    const listener = await joinedClient()
    sender.socket.send(encodeState(POSITION))
    const frame = await waitFor(() => framesFrom(listener, sender)[0], 'the forwarded state')
    expect(frame.state).toEqual(POSITION)
  })

  test('does not echo a state back to its sender', async () => {
    const sender = await joinedClient()
    await joinedClient()
    sender.socket.send(encodeState(POSITION))
    await quietPeriod()
    expect(framesFrom(sender, sender)).toEqual([])
  })

  test('shows a late joiner everyone already in the room', async () => {
    const early = await joinedClient()
    early.socket.send(encodeState(POSITION))
    await quietPeriod()
    const late = await joinedClient()
    const frame = await waitFor(() => framesFrom(late, early)[0], 'the existing player')
    expect(frame.state).toMatchObject({ position: POSITION.position })
  })

  test('tells the room when a player leaves', async () => {
    const leaving = await joinedClient()
    const staying = await joinedClient()
    leaving.socket.close()
    const left = await waitFor(() => textField(staying.received, 'leave'), 'a leave message')
    expect(left).toBe(leaving.id)
  })

  test('ignores states from a connection that has not joined a room', async () => {
    const { socket, received } = connect()
    await waitFor(() => textField(received, 'id'), 'an id')
    const listener = await joinedClient()
    socket.send(encodeState(POSITION))
    await quietPeriod()
    expect(listener.received.frames).toEqual([])
  })

  test('answers pings', async () => {
    const client = await joinedClient()
    client.socket.send(JSON.stringify({ ping: 42 }))
    const pong = await waitFor(() => client.received.text.find((message) => message.PONG === 42), 'a pong')
    expect(pong.PONG).toBe(42)
  })

  test('opens a second room when the first is full', async () => {
    const firstRoom = await Promise.all(Array.from({ length: ROOM_CAPACITY }, () => joinedClient()))
    const overflow = await joinedClient()
    expect(new Set(firstRoom.map((client) => client.roomName))).toEqual(new Set([`${ROOM_PREFIX}-1`]))
    expect(overflow.roomName).toBe(`${ROOM_PREFIX}-2`)
  })

  test('drops states with a broken outfit', async () => {
    const sender = await joinedClient()
    const listener = await joinedClient()
    sender.socket.send(encodeState({ outfitJson: 'not json' }))
    await quietPeriod()
    expect(framesFrom(listener, sender)).toEqual([])
  })

  test('drops frames larger than the protocol allows', async () => {
    const sender = await joinedClient()
    const listener = await joinedClient()
    sender.socket.send(new Uint8Array(MAX_FRAME_BYTES + 1))
    await quietPeriod()
    expect(framesFrom(listener, sender)).toEqual([])
  })

  test('limits how fast one player can send', async () => {
    const sender = await joinedClient()
    const listener = await joinedClient()
    for (let index = 0; index < FLOOD_MESSAGE_COUNT; index++) sender.socket.send(encodeState({ position: [index, 0, 0] }))
    await quietPeriod()
    expect(framesFrom(listener, sender).length).toBeLessThanOrEqual(MAXIMUM_RELAYED_PER_SECOND)
  })

  test('passes an emote on but not two in a row', async () => {
    const sender = await joinedClient()
    const listener = await joinedClient()
    sender.socket.send(encodeState({ emote: 1 }))
    sender.socket.send(encodeState({ emote: EMOTE_COUNT - 1 }))
    await quietPeriod()
    const emotes = framesFrom(listener, sender).map((frame) => frame.state?.emote)
    expect(emotes).toEqual([1])
  })
})
