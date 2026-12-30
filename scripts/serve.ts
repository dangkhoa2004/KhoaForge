// Serves the built site the way GitHub Pages does, below /KhoaForge/.
//   npm start [-- port]
import { existsSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const OUT = fileURLToPath(new URL('../out/', import.meta.url))
const BASE = process.env.BASE_PATH ?? '/KhoaForge'
export const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
}
const isFile = (path: string) => existsSync(path) && statSync(path).isFile()

export async function serve(port = 0) {
  if (!isFile(join(OUT, 'index.html'))) throw Error('Run "npm run build" first.')
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    // URL has already removed every "..", encoded ones included.
    let path = ''
    try {
      path = decodeURIComponent(url.pathname)
    } catch {
      // Not an address, so nothing is found.
    }
    // Previews have an origin of their own and still load the fonts. GitHub Pages sends this too.
    const headers = { 'access-control-allow-origin': '*' }
    const send = async (status: number, file: string) => response.writeHead(status, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file))
    if (path === BASE) return response.writeHead(301, { location: BASE + '/' }).end()
    const file = path.startsWith(BASE + '/') && !path.includes('..') ? join(OUT, path.slice(BASE.length)) : ''
    if (file && isFile(file)) return send(200, file)
    if (file && isFile(join(file, 'index.html')))
      return path.endsWith('/') ? send(200, join(file, 'index.html')) : response.writeHead(301, { location: url.pathname + '/' + url.search }).end()
    await send(404, join(OUT, '404.html'))
  })
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done))
  const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}/`
  return { address, close: () => server.close() }
}

if (import.meta.main) console.log('KhoaForge: ' + (await serve(Number(process.argv[2]) || 4173)).address)
