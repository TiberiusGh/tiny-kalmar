import { spawn, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'

const STARTUP_TIMEOUT_MS = 10000

export function freePort() {
  return new Promise<number>((resolve) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

export function startRelay(port: number, environment: Record<string, string> = {}) {
  return new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn(process.execPath, ['server/relay.ts'], {
      env: { ...process.env, ...environment, PORT: String(port), HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const timer = setTimeout(() => reject(new Error('relay did not start')), STARTUP_TIMEOUT_MS)
    child.stdout!.on('data', (chunk: Buffer) => {
      if (!chunk.toString().includes('relay listening')) return
      clearTimeout(timer)
      resolve(child)
    })
    child.on('exit', (code) => reject(new Error(`relay exited with ${code}`)))
  })
}
