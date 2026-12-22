// Two builds in one: `remote` is the Module Federation remote the shell loads (`drafting`,
// remoteEntry.js, exposing ./App), where React, the OTel API and the platform SDK come from the shell
// as strict singletons and the SDK is never bundled (import: false). `standalone` is the page served
// at / (http://localhost:5004 in dev, / in the image): no Module Federation, the SDK bundled, and with
// no shell around it every SDK API answers with its anonymous defaults (design doc §C2: denyAll, empty
// flags, console logger, the default locale). Both write to dist/; their file names never collide.
import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'
import { pluginPlatform } from '@bcbp-solutions-fzc-llc/webpack-preset/rsbuild'
import { readFileSync } from 'node:fs'
import { request, type IncomingMessage, type ServerResponse } from 'node:http'

// Hashed CSS, fonts and images live under /assets/ (served immutable); the remote's JS stays next to
// remoteEntry.js (the preset names it), the standalone page's JS goes to /assets/ too.
const assets = { js: 'assets', css: 'assets', font: 'assets', image: 'assets', svg: 'assets', media: 'assets', wasm: 'assets', assets: 'assets' }

// The dev server's runtime config (the standalone page loads /config/runtime.json): environment
// local and the local web-shell as auth.signInUrl. Deployed environments mount their own file over
// the image's default; nothing environment-specific is compiled in (build once, deploy everywhere).
const RUNTIME_LOCAL = new URL('./config/runtime.local.json', import.meta.url)

// `DRAFTING_AI_LOCAL=1 npm run dev`: Ask AI talks to the R&G of `docker compose --profile ai` instead of the
// fixtures. Dev server only; unset (the default), nothing below is used.
const AI_LOCAL = process.env.DRAFTING_AI_LOCAL === '1'
const AI_TARGET = new URL(process.env.DRAFTING_AI_URL ?? 'http://localhost:8095')

// The gateway's identity headers for a made-up test user (there is no sign-in on the standalone page).
const AI_IDENTITY = {
  'x-tenant-id': '7ca648b2-b432-4744-884c-35fd556a310c',
  'x-user-id': '4da18bde-7244-47ac-986c-665cd42caaaa',
  'x-tenant-roles': 'tenant_admin',
  'x-plan': 'pro',
  'x-departments': 'de9a0000-0000-4000-8000-000000000001:approver',
}
// The tender dev/ai/seed_document.py loads the sample documents into; the fixtures' own tender ids are not real.
const AI_TENDER = 'b1d00000-0000-4000-8000-000000000001'

/** The request body as the local R&G can answer it: only the sample documents are loaded. */
function localScope(url: string, body: Buffer) {
  const draft = url.startsWith('/api/v1/sections/drafts')
  if (!body.length || !(draft || url.startsWith('/api/v1/answers'))) return body
  const asked = JSON.parse(body.toString())
  return Buffer.from(
    JSON.stringify(
      draft
        ? { ...asked, tender_id: AI_TENDER, domain: 'local-dev', scope: { tender_id: AI_TENDER, collection_types: ['tender', 'tenant'] } }
        : { ...asked, scope: { collection_types: ['tenant'] } },
    ),
  )
}

function runtimeConfig() {
  const text = readFileSync(RUNTIME_LOCAL, 'utf8')
  if (!AI_LOCAL) return text
  const config = JSON.parse(text)
  return JSON.stringify({ ...config, flags: { ...config.flags, 'drafting.ai.live': true } })
}

// web-shell's dev server can forward its AI calls here (its DEV_LLM_URL), keeping the browser's Origin.
const AI_SHELL_ORIGIN = process.env.DRAFTING_AI_SHELL ?? 'http://localhost:5001'

/** /api/v1/* to the local R&G, for pages of this dev server or web-shell's only (it adds an identity, and CORS here is open). */
function proxyLocalAi(req: IncomingMessage, res: ServerResponse) {
  const { origin, host } = req.headers
  if (origin && origin !== `http://${host}` && origin !== AI_SHELL_ORIGIN) {
    res.writeHead(403).end()
    return
  }
  const chunks: Buffer[] = []
  req.on('data', (chunk: Buffer) => chunks.push(chunk))
  req.on('end', () => {
    const body = localScope(req.url ?? '', Buffer.concat(chunks))
    const upstream = request(
      new URL(req.url ?? '/', AI_TARGET),
      { method: req.method, headers: { ...req.headers, ...AI_IDENTITY, host: AI_TARGET.host, 'content-length': body.length } },
      (reply) => {
        res.writeHead(reply.statusCode ?? 502, reply.headers)
        reply.pipe(res)
      },
    )
    upstream.on('error', () => res.writeHead(502).end())
    res.on('close', () => upstream.destroy())
    upstream.end(body)
  })
}

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    define: {
      // The standalone page identity's build version (src/infrastructure/configuration/standalone.ts); its environment comes from runtime.json.
      'import.meta.env.BUILD_VERSION': JSON.stringify(process.env.BUILD_VERSION || process.env.npm_package_version || ''),
    },
  },
  output: {
    distPath: assets,
    // Both builds share dist/; `npm run build` empties it first.
    cleanDistPath: false,
    sourceMap: { css: false },
    // External script tags only: CSP script-src 'self' allows no inline script.
    inlineScripts: false,
    inlineStyles: false,
  },
  // Root-relative url()s in the CSS point at files in public/; leave them as written. Relative ones
  // (the self-hosted font files) are bundled.
  tools: { cssLoader: { url: { filter: (url: string) => !url.startsWith('/') } } },
  environments: {
    remote: {
      plugins: [pluginPlatform({ role: 'remote', name: 'drafting', exposes: { './App': './src/app/App.tsx' } })],
      // The shell loads only remoteEntry.js, which the preset adds; Rsbuild still needs an entry.
      source: { entry: { remote: './src/app/bootstrap/remote.ts' } },
      // Split only lazily loaded chunks. Rsbuild's default vendor groups also split the entries, and
      // a remoteEntry.js that needs other chunks starts asynchronously: window.__platform_mfe_drafting becomes a Promise
      // instead of the container, and the SDK's loadRemote refuses it.
      splitChunks: { preset: 'none', chunks: 'async' },
      tools: { htmlPlugin: false },
      // public/ is copied once, by the standalone build.
      server: { publicDir: false },
    },
    standalone: {
      source: { entry: { index: './src/app/bootstrap/main.tsx' } },
      html: { template: './index.html' },
      // Root-absolute URLs for the page's own scripts, styles and favicon. The preset sets
      // assetPrefix 'auto' (right for the remote, which is loaded from anywhere); in this HTML that
      // becomes relative ('assets/…'), and a reload of /drafting/sections/… would then ask for
      // /drafting/assets/… and get index.html back. The standalone page is always served at /.
      output: { assetPrefix: '/' },
    },
  },
  // The shell (http://localhost:5001) loads remoteEntry.js and its chunks cross-origin in dev.
  server: {
    port: 5004,
    strictPort: true,
    host: 'localhost',
    historyApiFallback: true,
    cors: { origin: '*' },
    // `rsbuild dev` and `rsbuild preview`: /config/runtime.json from config/runtime.local.json.
    setup: ({ server }) => {
      server.middlewares.use((req, res, next) => {
        if (AI_LOCAL && req.url?.startsWith('/api/v1/')) return proxyLocalAi(req, res)
        if (req.method !== 'GET' || req.url?.split('?')[0] !== '/config/runtime.json') return next()
        res.setHeader('content-type', 'application/json')
        res.setHeader('cache-control', 'no-cache')
        res.end(runtimeConfig())
      })
    },
  },
  // No dev client: Rsbuild would inject it into remoteEntry.js too, which makes the container start
  // asynchronously, and the SDK's loadRemote then finds no window.__platform_mfe_drafting. Reload the shell by hand.
  dev: { hmr: false, liveReload: false },
})
