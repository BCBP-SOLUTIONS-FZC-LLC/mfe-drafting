// @vitest-environment node
// Guards against re-implementing the platform SDK (CLAUDE.md: "Use the platform SDK; never reimplement it"):
// 1. No module-level declaration in this remote has the name of an SDK public export.
// 2. Tests answer errors with the SDK's /testing mockProblem, never a hand-built problem body (a line that sets
//    the non-standard `errorCode` extension is exempt: mockProblem has no way to).
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..')
const sdkDist = join(root, 'node_modules/@bcbp-solutions-fzc-llc/frontend-sdk/dist')

const walk = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name), ext) : ext.test(e.name) ? [join(dir, e.name)] : [],
  )

/** Every name the SDK exports from its public subpaths (dist/<subpath>/index.d.ts). */
function sdkExports(): Map<string, string> {
  const names = new Map<string, string>()
  for (const sub of readdirSync(sdkDist, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    let dts: string
    try {
      dts = readFileSync(join(sdkDist, sub.name, 'index.d.ts'), 'utf8')
    } catch {
      continue
    }
    for (const [, list] of dts.matchAll(/export (?:type )?\{([^}]*)\}/g)) {
      for (const part of list!.split(',')) {
        const name = part.trim().split(/\s+as\s+/).pop()
        if (name) names.set(name, `/${sub.name}`)
      }
    }
  }
  return names
}

const ownFiles = [...walk(join(root, 'src'), /\.(ts|tsx)$/), ...walk(join(root, 'config'), /\.(mjs|ts)$/)]
const MODULE_LEVEL_DECLARATION = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|class|interface|type)\s+([A-Za-z_$][\w$]*)/gm

describe('no re-implementation of an SDK export', () => {
  it('reads the SDK exports (sanity: the guard is not vacuous)', () => {
    const sdk = sdkExports()
    expect(sdk.size).toBeGreaterThan(100)
    for (const known of ['loadRemote', 'storage', 'mockProblem', 'getServiceMeter', 'formatDate', 'getFlag']) expect(sdk.has(known)).toBe(true)
  })

  it('no module-level name in this remote is an SDK export', () => {
    const sdk = sdkExports()
    const collisions = ownFiles.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(MODULE_LEVEL_DECLARATION)]
        .map((m) => m[1]!)
        .filter((name) => sdk.has(name))
        .map((name) => `${relative(root, file)}: "${name}" is exported by the SDK (${sdk.get(name)}); import it instead and delete this copy`),
    )
    expect(collisions).toEqual([])
  })

  it('catches a collision (the check itself works)', () => {
    const sdk = sdkExports()
    const probe = 'export function loadRemote() {}\nconst storage = 1\n  const navigate = 2\nimport { type Workspace } from "x"\n'
    expect([...probe.matchAll(MODULE_LEVEL_DECLARATION)].map((m) => m[1]).filter((n) => sdk.has(n!))).toEqual(['loadRemote', 'storage'])
  })
})

describe('no hand-built problem responses', () => {
  const HAND_BUILT = /\{\s*(?:type:\s*['"]about:blank['"]|title:\s*['"](?:Unauthorized|Forbidden|Not Found|Bad Request|Conflict|Too Many Requests|Internal Server Error|Bad Gateway|Service Unavailable|Gateway Timeout)['"])/

  it('tests and config use the SDK mockProblem', () => {
    const files = [...walk(join(root, 'test'), /\.(ts|tsx)$/), ...walk(join(root, 'config'), /\.(mjs|ts)$/)].filter((f) => !f.endsWith('no-sdk-duplicates.test.ts'))
    const found = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) => (HAND_BUILT.test(line) && !/errorCode/.test(line) ? [`${relative(root, file)}:${i + 1}: hand-built problem body; use mockProblem(PlatformProblemTypes.…)`] : [])),
    )
    expect(found).toEqual([])
  })

  it('catches a hand-built one (the check itself works)', () => {
    expect(HAND_BUILT.test("Response.json({ title: 'Unauthorized', status: 401 })")).toBe(true)
    expect(HAND_BUILT.test('mockProblem(PlatformProblemTypes.Unauthorized)')).toBe(false)
  })
})

describe('the platform rules CLAUDE.md names', () => {
  const src = walk(join(root, 'src'), /\.(ts|tsx)$/).map((f) => [relative(root, f), readFileSync(f, 'utf8')] as const)
  const offenders = (re: RegExp, allow: RegExp = /$^/) => src.filter(([f, code]) => re.test(code) && !allow.test(f)).map(([f]) => f)

  it('no raw browser storage', () => expect(offenders(/\b(?:localStorage|sessionStorage)\b/)).toEqual([]))
  it('no unsafe HTML', () => expect(offenders(/dangerouslySetInnerHTML|\.innerHTML\s*=/)).toEqual([]))
  // ADR 0007 covers the AI routes. The Workflow Stream Gateway (runEvents.http.ts) is a different stream and
  // legitimately uses the SDK's openEventStream.
  it('AI streams are read only through the port: no hand-written fetch reader or openEventStream', () =>
    expect(offenders(/\.body\??\.getReader\(|openEventStream/, /^src\/infrastructure\/api\/runEvents\.http\.ts$/)).toEqual([]))
  it('metrics come from getServiceMeter only, defined in infrastructure/telemetry/metrics.ts', () =>
    expect(offenders(/\bgetServiceMeter\b/, /^src\/infrastructure\/telemetry\/metrics\.ts$/)).toEqual([]))

  // Logs, metrics and traces leave this remote only through the platform SDK (/logging, /metrics, /tracing).
  it('no console output', () => expect(offenders(/\bconsole\s*\.\s*(log|info|warn|error|debug|trace)\b/)).toEqual([]))
  it('no OpenTelemetry package, exporter or beacon of our own', () =>
    expect(offenders(/@opentelemetry\/|navigator\.sendBeacon|new\s+PerformanceObserver/)).toEqual([]))
  it('only infrastructure imports the SDK telemetry runtime; other layers import types or use the telemetry port', () => {
    const RUNTIME = /import\s+(?!type\b)[^;]*?from\s+['"]@bcbp-solutions-fzc-llc\/frontend-sdk\/(logging|metrics|tracing)['"]/
    expect(offenders(RUNTIME, /^src\/infrastructure\//)).toEqual([])
  })
  it('catches each (the checks themselves work)', () => {
    expect(/\bconsole\s*\.\s*(log|warn)\b/.test('console.warn("x")')).toBe(true)
    expect(/@opentelemetry\//.test("import { trace } from '@opentelemetry/api'")).toBe(true)
    const RUNTIME = /import\s+(?!type\b)[^;]*?from\s+['"]@bcbp-solutions-fzc-llc\/frontend-sdk\/(logging|metrics|tracing)['"]/
    expect(RUNTIME.test("import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'")).toBe(true)
    expect(RUNTIME.test("import type { LogLevel } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'")).toBe(false)
  })

  // Behaviour the SDK already has: use it, so locale, time zone and id rules stay the platform's.
  it('numbers and dates are formatted by the SDK (formatNumber, formatDate), not Intl or toLocale*', () =>
    expect(offenders(/\bIntl\.(NumberFormat|DateTimeFormat|RelativeTimeFormat)|\.toLocale(Date|Time)?String\(/)).toEqual([]))
  it('ids come from the SDK (newRequestId), not crypto.randomUUID or Math.random', () =>
    expect(offenders(/crypto\.randomUUID|Math\.random\(/, /^src\/infrastructure\/fixtures\//)).toEqual([]))
  it('no own online/offline detection (the SDK has isOnline, subscribeOnline, useOnlineStatus)', () =>
    expect(offenders(/navigator\.onLine|addEventListener\(['"](?:online|offline)['"]/)).toEqual([]))
  it('no own token, header or retry handling around ApiClient', () =>
    expect(offenders(/['"]authorization['"]|\bBearer\b|x-request-id|x-tenant-id|getAccessToken/i)).toEqual([]))
})
