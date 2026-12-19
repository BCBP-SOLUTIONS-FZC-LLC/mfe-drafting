// The real-browser suite's servers (test/browser/README.md):
//
// - the app (http://127.0.0.1:<port>): the production build in dist/ as the nginx image serves it. The response
//   headers are READ from nginx/document-headers.conf and nginx/security-headers.conf (the one copy), the SPA rule and
//   the cache/CORS rules from nginx/default.conf are repeated below, and /config/runtime.json is dist/config/runtime.json.
//   Recorders for /otel/*, /csp-report and /api/*; GET /__test/state and /__test/reset.
// - a host (http://127.0.0.1:<port>), a second ORIGIN standing in for web-shell: a page that loads the app's
//   remoteEntry.js cross-origin with `crossorigin="anonymous"` and the integrity from dist/remote-manifest-entry.json,
//   exactly as the SDK's loadRemote does, so the container contract is checked in a real browser.
//
// Plain HTTP: the standalone document's CSP has no upgrade-insecure-requests, so no engine rewrites the requests.
import { readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '..', '..')
const DIST = join(ROOT, 'dist')

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
}

/** `add_header` lines of an nginx include, as [name, value]. `include` lines are followed. */
function headersOf(file: string): [string, string][] {
  const conf = readFileSync(join(ROOT, 'nginx', file), 'utf8')
  const out: [string, string][] = []
  for (const line of conf.split('\n')) {
    const include = /^\s*include\s+\/etc\/nginx\/([\w.-]+);/.exec(line)
    if (include) out.push(...headersOf(include[1]!))
    const h = /^\s*add_header\s+(\S+)\s+"(.*)"(?:\s+always)?;/.exec(line)
    if (h) out.push([h[1]!, h[2]!])
  }
  return out
}

/** The CSP the image sends with the standalone document. */
export const documentCsp = (): string => headersOf('document-headers.conf').find(([n]) => n === 'Content-Security-Policy')![1]

export interface Recorded {
  csp: unknown[]
  otel: { path: string; body: string }[]
  api: { method: string; path: string }[]
  /** Every request path the app origin served, with its status. */
  served: { path: string; status: number }[]
}
const fresh = (): Recorded => ({ csp: [], otel: [], api: [], served: [] })
let recorded = fresh()

const body = (req: IncomingMessage) =>
  new Promise<string>((resolve) => {
    let s = ''
    req.on('data', (c) => (s += c))
    req.on('end', () => resolve(s))
  })

function send(res: ServerResponse, status: number, headers: [string, string][], data: string | Buffer, path: string) {
  recorded.served.push({ path, status })
  res.statusCode = status
  for (const [n, v] of headers) res.appendHeader(n, v)
  res.end(data)
}

/** nginx/default.conf's rules for the app origin. */
async function app(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://x')
  const path = decodeURIComponent(url.pathname)
  const security = headersOf('security-headers.conf')
  const doc = headersOf('document-headers.conf')

  if (path === '/__test/state') return void res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(recorded))
  if (path === '/__test/reset') {
    recorded = fresh()
    return void res.writeHead(204).end()
  }
  if (path === '/csp-report' && req.method === 'POST') {
    const raw = await body(req)
    try {
      recorded.csp.push(JSON.parse(raw))
    } catch {
      recorded.csp.push(raw)
    }
    return void res.writeHead(204).end()
  }
  if (path.startsWith('/otel/')) {
    recorded.otel.push({ path, body: await body(req) })
    return void res.writeHead(202).end()
  }
  if (path.startsWith('/api/')) {
    recorded.api.push({ method: req.method ?? 'GET', path })
    return send(res, 404, security, '', path)
  }
  if (path === '/healthz') return send(res, 200, [...security, ['content-type', 'text/plain']], 'ok\n', path)
  if (/\/\./.test(path) || /^\/(config|remotes|otel|csp-report)(\/|$)/.test(path) && path !== '/config/runtime.json') return send(res, 404, security, '', path)

  const file = normalize(join(DIST, path))
  const read = (p: string) => {
    try {
      return p.startsWith(DIST) ? readFileSync(p) : undefined
    } catch {
      return undefined
    }
  }
  const ext = extname(path)
  const cors: [string, string][] = [['Access-Control-Allow-Origin', '*'], ['Cross-Origin-Resource-Policy', 'cross-origin']]
  const type: [string, string][] = [['content-type', MIME[ext] ?? 'application/octet-stream']]

  if (path === '/remoteEntry.js') {
    const data = read(file)
    return data ? send(res, 200, [...security, ['Cache-Control', 'no-cache'], ...cors, ...type], data, path) : send(res, 404, security, '', path)
  }
  if (path.startsWith('/assets/') || /^\/[0-9a-z_-]+\.[0-9a-f]{16}\.(js|css)$/.test(path)) {
    const data = read(file)
    return data ? send(res, 200, [...security, ['Cache-Control', 'public, max-age=31536000, immutable'], ...cors, ...type], data, path) : send(res, 404, security, '', path)
  }
  if (ext && /^\.(js|mjs|css|map|json|png|jpg|jpeg|gif|svg|webp|avif|ico|woff|woff2|ttf|txt|xml|webmanifest|html|htm)$/i.test(ext) && path !== '/index.html') {
    const data = read(file)
    return data ? send(res, 200, [...security, ['Cache-Control', 'no-cache'], ...type], data, path) : send(res, 404, security, '', path)
  }
  // `/` and every extension-less path: index.html.
  return send(res, 200, [...doc, ...type.slice(0, 0), ['content-type', MIME['.html']!]], readFileSync(join(DIST, 'index.html')), path)
}

/** The host: a page on another origin that loads the app's remote the way the shell does. */
function host(appOrigin: string) {
  const entry = JSON.parse(readFileSync(join(DIST, 'remote-manifest-entry.json'), 'utf8')).drafting as { integrity: string }
  const page = `<!doctype html><meta charset="utf-8"><title>host</title><div id="out"></div>
<script src="${appOrigin}/remoteEntry.js" crossorigin="anonymous" integrity="${entry.integrity}" id="entry"></script>
<script src="/probe.js"></script>`
  const probe = `const c = window.__platform_mfe_drafting
window.__probe = { type: typeof c, isPromise: c instanceof Promise, hasGet: typeof c?.get === 'function', hasInit: typeof c?.init === 'function' }
document.getElementById('out').textContent = JSON.stringify(window.__probe)`
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const path = new URL(req.url ?? '/', 'http://x').pathname
    if (path === '/probe.js') return void res.writeHead(200, { 'content-type': MIME['.js']! }).end(probe)
    res.writeHead(200, { 'content-type': MIME['.html']!, 'Content-Security-Policy': `default-src 'self'; script-src 'self' ${appOrigin}; style-src 'self' ${appOrigin}; font-src ${appOrigin}; img-src 'self' ${appOrigin} data:` }).end(page)
  }
}

function listen(handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>): Promise<Server> {
  return new Promise((resolve) => {
    const s = createServer((req, res) => void handler(req, res).catch(() => res.writeHead(500).end()))
    s.listen(0, '127.0.0.1', () => resolve(s))
  })
}
const origin = (s: Server) => `http://127.0.0.1:${(s.address() as AddressInfo).port}`

export async function startServers(): Promise<{ app: string; host: string; close: () => Promise<void> }> {
  const appServer = await listen(app)
  const hostServer = await listen(host(origin(appServer)))
  const close = () => Promise.all([appServer, hostServer].map((s) => new Promise<void>((r) => s.close(() => r())))).then(() => undefined)
  return { app: origin(appServer), host: origin(hostServer), close }
}
