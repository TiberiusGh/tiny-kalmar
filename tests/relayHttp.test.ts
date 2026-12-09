import type { ChildProcess } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { freePort, startRelay } from './support/relayProcess'

const PAGE = '<!doctype html><title>Tiny Kalmar</title>'
const SECRET = 'outside the static directory'

let relay: ChildProcess
let port = 0
let baseUrl = ''
let temporaryRoot = ''

function rawRequest(requestLine: string, headers = 'Host: localhost') {
  return new Promise<string>((resolve, reject) => {
    let response = ''
    const socket = connect(port, '127.0.0.1', () => socket.write(`${requestLine}\r\n${headers}\r\nConnection: close\r\n\r\n`))
    socket.on('data', (chunk) => (response += chunk.toString()))
    socket.on('end', () => resolve(response))
    socket.on('error', reject)
  })
}

async function createStaticDirectory() {
  temporaryRoot = await mkdtemp(join(tmpdir(), 'tiny-kalmar-static-'))
  const staticDirectory = join(temporaryRoot, 'dist')
  await mkdir(join(staticDirectory, 'assets'), { recursive: true })
  await mkdir(join(staticDirectory, 'avatar'), { recursive: true })
  await writeFile(join(staticDirectory, 'index.html'), PAGE)
  await writeFile(join(staticDirectory, 'assets', 'index-abc123.js'), 'console.log("hashed")')
  await writeFile(join(staticDirectory, 'avatar', 'body.glb'), new Uint8Array([103, 108, 84, 70]))
  await writeFile(join(temporaryRoot, 'secret.txt'), SECRET)
  return staticDirectory
}

beforeAll(async () => {
  const staticDirectory = await createStaticDirectory()
  port = await freePort()
  relay = await startRelay(port, { STATIC_DIRECTORY: staticDirectory })
  baseUrl = `http://127.0.0.1:${port}`
})

afterAll(async () => {
  relay.kill()
  await rm(temporaryRoot, { recursive: true, force: true })
})

describe('relay web server', () => {
  test('survives a request with a malformed Host header', async () => {
    const response = await rawRequest('GET / HTTP/1.1', 'Host: a b')
    expect(response).toMatch(/^HTTP\/1\.1 200/)
    expect((await fetch(`${baseUrl}/`)).status).toBe(200)
  })

  test('rejects a request target it cannot parse and keeps running', async () => {
    const response = await rawRequest('GET http://[ HTTP/1.1')
    expect(response).toMatch(/^HTTP\/1\.1 400/)
    expect((await fetch(`${baseUrl}/`)).status).toBe(200)
  })

  test('serves the page at the root and asks the browser to revalidate it', async () => {
    const response = await fetch(`${baseUrl}/?lang=en`)
    expect(await response.text()).toBe(PAGE)
    expect(response.headers.get('cache-control')).toBe('no-cache')
    expect(response.headers.get('etag')).toBeTruthy()
  })

  test('answers paths that are not files with 404 instead of the page', async () => {
    for (const path of ['/grafana', '/wp-admin', '/some/route', '/avatar', '/ws']) {
      const response = await fetch(`${baseUrl}${path}`)
      expect({ path, status: response.status }).toEqual({ path, status: 404 })
      expect(await response.text()).not.toBe(PAGE)
    }
  })

  test('answers an unchanged model with 304 so repeat visits skip the download', async () => {
    const first = await fetch(`${baseUrl}/avatar/body.glb`)
    expect(first.headers.get('content-type')).toBe('model/gltf-binary')
    const repeat = await fetch(`${baseUrl}/avatar/body.glb`, { headers: { 'If-None-Match': first.headers.get('etag')! } })
    expect(repeat.status).toBe(304)
  })

  test('caches hashed build assets for a year', async () => {
    const response = await fetch(`${baseUrl}/assets/index-abc123.js`)
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
  })

  test('never serves files outside the static directory', async () => {
    const attempts = ['GET /../secret.txt HTTP/1.1', 'GET /%2e%2e/secret.txt HTTP/1.1', 'GET /..%2fsecret.txt HTTP/1.1']
    for (const attempt of attempts) {
      const response = await rawRequest(attempt)
      expect(response).not.toContain(SECRET)
    }
  })
})
