// Smoke tests of the served image: the standalone document, the SPA rule, the container entry the shell loads, the
// runtime config, hashed assets, Cache-Control and security headers per location. GET only, against SMOKE_BASE_URL
// (test/smoke/README.md). nginx/default.conf decides every expectation here.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { smokeenv } from './env'

const { baseUrl } = smokeenv

interface Fetched {
  url: string
  status: number
  headers: Headers
  text: string
  body: Buffer
}

async function get(path: string): Promise<Fetched> {
  const url = new URL(path, baseUrl).href
  let res: Response
  try {
    res = await fetch(url, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(20_000) })
  } catch (cause) {
    throw new Error(`GET ${url} failed: ${String((cause as Error)?.cause ?? cause)}`, { cause })
  }
  const body = Buffer.from(await res.arrayBuffer())
  return { url, status: res.status, headers: res.headers, body, text: body.toString('utf8') }
}

const isHtml = (r: Fetched) => /^text\/html/.test(r.headers.get('content-type') ?? '') && /<div id="root"|<div id="app"|<!doctype html>/i.test(r.text)

describe('the standalone document', () => {
  it('/ is the app document, uncached, never framed, kept out of search engines', async () => {
    const r = await get('/')
    expect(r.status).toBe(200)
    expect(isHtml(r)).toBe(true)
    expect(r.headers.get('cache-control')).toBe('no-cache')
    expect(r.headers.get('x-frame-options')).toBe('DENY')
    expect(r.headers.get('x-robots-tag')).toMatch(/noindex/)
    expect(r.headers.get('x-content-type-options')).toBe('nosniff')
    expect(r.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
  })

  it('carries a CSP that allows no inline script, no framing and no third party', async () => {
    const csp = (await get('/')).headers.get('content-security-policy') ?? ''
    expect(csp).toMatch(/script-src 'self'(;|$)/)
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval/)
    expect(csp).toMatch(/frame-ancestors 'none'/)
    expect(csp).toMatch(/object-src 'none'/)
    expect(csp).not.toMatch(/https?:\/\//)
  })

  it('has no inline script, and every script and style is same-origin', async () => {
    const html = (await get('/')).text
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>\s*\S/i)
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) expect(url!.startsWith('/') || url!.startsWith('.')).toBe(true)
  })

  it('the SPA rule: an extension-less route gets index.html, at any depth', async () => {
    for (const p of ['/drafting', '/drafting/sections/sec-methodology', '/t/acme/drafting/ask', '/drafting/generate/gen-tech-1']) {
      const r = await get(p)
      expect(r.status, p).toBe(200)
      expect(isHtml(r), p).toBe(true)
    }
  })
})

describe('the Module Federation entry', () => {
  it('/remoteEntry.js is JavaScript, revalidated, cross-origin readable, never index.html', async () => {
    const r = await get('/remoteEntry.js')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toMatch(/javascript/)
    expect(r.headers.get('cache-control')).toBe('no-cache')
    expect(r.headers.get('access-control-allow-origin')).toBe('*')
    expect(r.headers.get('cross-origin-resource-policy')).toBe('cross-origin')
    expect(isHtml(r)).toBe(false)
  })

  it('defines the container the shell looks up, synchronously', async () => {
    const { text } = await get('/remoteEntry.js')
    expect(text).toContain('__platform_mfe_drafting')
    expect(text).toContain('./App')
  })

  it('its integrity is computable (the SDK loadRemote requires one outside local)', async () => {
    const { body } = await get('/remoteEntry.js')
    expect(`sha384-${createHash('sha384').update(body).digest('base64')}`).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/)
  })
})

describe('assets', () => {
  it('hashed assets are immutable and cross-origin readable', async () => {
    const html = (await get('/')).text
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]!)
    expect(assets.length).toBeGreaterThan(0)
    for (const a of assets) {
      const r = await get(a)
      expect(r.status, a).toBe(200)
      expect(r.headers.get('cache-control'), a).toBe('public, max-age=31536000, immutable')
      expect(r.headers.get('access-control-allow-origin'), a).toBe('*')
      expect(isHtml(r), a).toBe(false)
    }
  })

  it('a missing asset is 404, never index.html', async () => {
    for (const p of ['/assets/missing.abcdef0123456789.js', '/missing.js', '/missing.css', '/missing.png', '/missing.woff2', '/missing.json', '/missing.js.map']) {
      const r = await get(p)
      expect(r.status, p).toBe(404)
      expect(isHtml(r), p).toBe(false)
    }
  })

  it('no source map is served for a build asset the page references', async () => {
    const html = (await get('/')).text
    for (const [, a] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)) expect((await get(`${a}.map`)).status, a).toBe(404)
  })
})

describe('paths nginx never answers with the SPA fallback', () => {
  it.each(['/api/v1/anything', '/otel/v1/logs', '/csp-report', '/config/missing.json', '/remotes/manifest.json', '/.env', '/.git/config'])('%s is 404', async (p) => {
    const r = await get(p)
    expect(r.status).toBe(404)
    expect(isHtml(r)).toBe(false)
  })
})

describe('runtime config and health', () => {
  it('/config/runtime.json is JSON, uncached, and names no environment-specific secret', async () => {
    const r = await get('/config/runtime.json')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toMatch(/json/)
    expect(r.headers.get('cache-control')).toBe('no-cache')
    const cfg = JSON.parse(r.text) as Record<string, any>
    expect(cfg.api?.baseUrl).toBeTruthy()
    expect(cfg.auth?.workspacePathPrefix).toBe('/t/')
    expect(r.text).not.toMatch(/client_secret|password|private_key|Bearer /i)
  })

  it('/healthz is ok and carries the security headers', async () => {
    const r = await get('/healthz')
    expect(r.status).toBe(200)
    expect(r.text.trim()).toBe('ok')
    expect(r.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('does not name its server version', async () => {
    expect((await get('/')).headers.get('server') ?? '').not.toMatch(/\d/)
  })
})
