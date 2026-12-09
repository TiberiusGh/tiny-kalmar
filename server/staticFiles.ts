import { readFile, stat } from 'node:fs/promises'
import type { Stats } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const HASHED_ASSET_CACHE = 'public, max-age=31536000, immutable'
const REVALIDATE_EVERY_TIME = 'no-cache'

function mimeTypeOf(filePath: string) {
  return MIME_TYPES[extname(filePath)] ?? 'application/octet-stream'
}

function requestPathname(requestUrl: string | undefined) {
  try {
    return new URL(requestUrl ?? '/', 'http://localhost').pathname
  } catch {
    return null
  }
}

function filePathFor(root: string, pathname: string) {
  if (extname(pathname) === '') return join(root, 'index.html')
  const filePath = resolve(root, `.${pathname}`)
  if (!filePath.startsWith(root + sep)) return null
  return filePath
}

function cacheControlFor(pathname: string) {
  if (pathname.startsWith('/assets/')) return HASHED_ASSET_CACHE
  return REVALIDATE_EVERY_TIME
}

function etagOf(stats: Stats) {
  return `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs).toString(16)}"`
}

async function fileStats(filePath: string) {
  try {
    const stats = await stat(filePath)
    return stats.isFile() ? stats : null
  } catch {
    return null
  }
}

function respondWithText(response: ServerResponse, status: number, text: string) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  response.end(text)
}

export function createStaticFileHandler(staticDirectory: string) {
  const root = resolve(staticDirectory)

  async function serve(request: IncomingMessage, response: ServerResponse) {
    const pathname = requestPathname(request.url)
    if (pathname === null) return respondWithText(response, 400, 'Bad request')
    const filePath = filePathFor(root, pathname)
    if (filePath === null) return respondWithText(response, 400, 'Bad request')
    const stats = await fileStats(filePath)
    if (stats === null) return respondWithText(response, 404, 'Not found')

    const etag = etagOf(stats)
    const headers = { 'Content-Type': mimeTypeOf(filePath), 'Cache-Control': cacheControlFor(pathname), ETag: etag }
    if (request.headers['if-none-match'] === etag) {
      response.writeHead(304, headers)
      response.end()
      return
    }
    const content = await readFile(filePath)
    response.writeHead(200, headers)
    response.end(content)
  }

  return function handleRequest(request: IncomingMessage, response: ServerResponse) {
    serve(request, response).catch(() => {
      if (response.headersSent) return void response.destroy()
      respondWithText(response, 500, 'Server error')
    })
  }
}
