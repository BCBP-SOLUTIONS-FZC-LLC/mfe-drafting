// CI validation of drafting's metrics against the Enterprise Platform Observability Standard
// (docs/observability/metrics.md): namespace, suffixes, required and prohibited labels, label
// vocabularies, SDK and registry compliance, and the inventory page. Then what the code records.
import { loadManifest } from '@bcbp-solutions-fzc-llc/frontend-sdk/mfe'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { createTestPlatform, renderMetricInventory } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_ID } from '../../../src/shared/constants/app'
import { createQueryClient } from '../../../src/app/App'
import { useLoadable } from '../../../src/presentation/features/useLoadable'
import { METRICS, METRIC_PREFIX, metricsTelemetry, recordMetric, stepUpRequested } from '../../../src/infrastructure/telemetry/metrics'

const ROOT = join(__dirname, '../../..')
type Registry = {
  constLabels: string[]
  prohibitedLabels: string[]
  prohibitedLabelSuffixes: string[]
  exemptPrefixes: string[]
  labels: Record<string, { values?: string[] }>
  metrics: { name: string }[] | Record<string, unknown>
  legacyNames: string[]
}
const registry = JSON.parse(
  readFileSync(join(ROOT, 'node_modules/@bcbp-solutions-fzc-llc/frontend-sdk/contracts/metric-registry.json'), 'utf8'),
) as Registry
const registryNames = new Set(Array.isArray(registry.metrics) ? registry.metrics.map((m) => m.name) : Object.keys(registry.metrics))
const definitions = Object.values(METRICS)

/** This remote in the manifest, as web-shell loads it before ./App: the SDK scopes metrics by it. */
async function inShell() {
  const platform = createTestPlatform()
  vi.stubGlobal('fetch', async () =>
    Response.json({ [APP_ID]: { entry: '/remotes/drafting/0.0.0/remoteEntry.js', version: '0.0.0', ownerDomain: 'portal' } }),
  )
  await loadManifest()
  vi.unstubAllGlobals()
  return platform
}

/** The recorded series of `name` (Prometheus text from the SDK), without HELP/TYPE lines. */
const series = (name: string) =>
  renderMetricInventory()
    .split('\n')
    .filter((l) => l.startsWith(`${name}{`) || l.startsWith(`${name} `))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('metric definitions (observability standard)', () => {
  it('are Tier 3: portal_drafting_*, never platform_*, a registry metric or a legacy name', () => {
    expect(METRIC_PREFIX).toBe(`portal_${APP_ID}_`)
    for (const d of definitions) {
      expect(d.name, d.name).toMatch(/^portal_drafting_[a-z0-9_]+$/)
      expect(registryNames.has(d.name), d.name).toBe(false)
      expect(registry.legacyNames, d.name).not.toContain(d.name)
      expect(registry.exemptPrefixes.some((p) => d.name.startsWith(p)), d.name).toBe(false)
    }
  })

  it('end counters in _total and histograms in _seconds', () => {
    for (const d of definitions) expect(d.name, d.name).toMatch(d.type === 'counter' ? /_total$/ : /_seconds$/)
  })

  it('declare no central or prohibited label, at most 8, each with a closed value set', () => {
    for (const d of definitions) {
      const labels = Object.keys(d.labels)
      expect(labels.length, d.name).toBeLessThanOrEqual(8)
      for (const label of labels) {
        expect(label, d.name).toMatch(/^[a-z][a-z0-9_]*$/)
        expect(registry.constLabels, d.name).not.toContain(label)
        expect(registry.prohibitedLabels, d.name).not.toContain(label)
        expect(registry.prohibitedLabelSuffixes.some((s) => label.endsWith(s)), `${d.name} ${label}`).toBe(false)
        const values = (d.labels as Record<string, readonly string[]>)[label]!
        expect(values.length, `${d.name} ${label}`).toBeGreaterThan(0)
        const vocabulary = registry.labels[label]?.values
        if (vocabulary) for (const v of values) expect(vocabulary, `${d.name} ${label}=${v}`).toContain(v)
      }
    }
  })

  it('are accepted by the SDK, which injects domain, service and environment', async () => {
    await inShell()
    recordMetric('screenLoads', 1, { screen: 'section', trigger: 'initial', outcome: 'success' })
    recordMetric('screenLoadDuration', 0.5, { screen: 'section', outcome: 'success' })
    recordMetric('stepUpRequests', 1, {})
    recordMetric('stepUpResults', 1, { outcome: 'success' })
    recordMetric('actions', 1, { action: 'save', outcome: 'failure' })
    recordMetric('generations', 1, { kind: 'draft', result: 'verified' })
    const inventory = renderMetricInventory()
    for (const d of definitions) {
      expect(inventory, d.name).toContain(`# TYPE ${d.name} ${d.type}`)
      for (const line of series(d.name)) expect(line).toMatch(/domain="portal",environment="test",.*service="drafting"/)
    }
  })

  it('match the inventory in docs/observability/metrics.md', () => {
    const doc = readFileSync(join(ROOT, 'docs/observability/metrics.md'), 'utf8')
    const rows = new Map(
      [...doc.matchAll(/^\| `(portal_drafting_[a-z0-9_]+)` \| (\w+) \| ([^|]*) \| ([^|]*) \|$/gm)].map((m) => [m[1]!, m]),
    )
    expect([...rows.keys()].sort()).toEqual(definitions.map((d) => d.name).sort())
    for (const d of definitions) {
      const row = rows.get(d.name)!
      expect(row[2], d.name).toBe(d.type)
      const labels = Object.entries(d.labels as Record<string, readonly string[]>)
        .map(([l, vs]) => `\`${l}\` (${vs.map((v) => `\`${v}\``).join(', ')})`)
        .join(', ')
      expect(row[3]!.trim(), d.name).toBe(labels || '—')
      expect(row[4]!.trim(), d.name).toBe(d.help)
    }
  })
})

/** useLoadable reads through TanStack Query: a fresh client per hook, as App makes one per mount. */
function Wrapper({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
const renderLoadable = <T,>(callback: () => T) => renderHook(callback, { wrapper: Wrapper })

describe('recording', () => {
  it('leaves run-time validation to the SDK: it drops a value outside a registry vocabulary', async () => {
    await inShell()
    recordMetric('screenLoads', 1, { screen: 'section', trigger: 'initial', outcome: 'timeout' as never })
    expect(series('portal_drafting_screen_loads_total')).toEqual([])
  })

  it('records nothing and warns once without the remote in the manifest (standalone)', () => {
    const { logs } = createTestPlatform()
    expect(() => {
      stepUpRequested()
      stepUpRequested()
    }).not.toThrow()
    expect(series('portal_drafting_step_up_requests_total')).toEqual([])
    expect(logs.filter((l) => l.body === 'drafting metrics unavailable').length).toBeLessThanOrEqual(1)
  })

  it('counts and times a finished screen load, and a retry as a refresh', async () => {
    await inShell()
    const { result } = renderLoadable(() => useLoadable('sections', async () => ['methodology'], [], metricsTelemetry))
    await waitFor(() => expect(result.current.data).toEqual(['methodology']))
    const first = series('portal_drafting_screen_loads_total')
    expect(first.some((l) => l.includes('screen="sections"') && l.includes('trigger="initial"') && l.includes('outcome="success"'))).toBe(true)
    expect(renderMetricInventory()).toMatch(/portal_drafting_screen_load_duration_seconds_(bucket|sum|count)\{[^}\n]*screen="sections"/)

    result.current.retry()
    await waitFor(() => {
      expect(
        series('portal_drafting_screen_loads_total').some((l) => l.includes('trigger="refresh"') && l.includes('outcome="success"')),
      ).toBe(true)
    })
  })

  it('skips the metric when the load settles after its signal was aborted', async () => {
    await inShell()
    let signal: AbortSignal | undefined
    let resolve: (value: string[]) => void = () => undefined
    const { unmount } = renderLoadable(() =>
      useLoadable(
        'info',
        (next) => {
          signal = next
          return new Promise((done) => {
            resolve = done
          })
        },
        [],
        metricsTelemetry,
      ),
    )
    unmount()
    resolve(['late'])
    await Promise.resolve()
    expect(signal?.aborted).toBe(true)
    expect(series('portal_drafting_screen_loads_total')).toEqual([])
  })

  it('skips the error metric when a load rejects after its signal was aborted', async () => {
    await inShell()
    let reject: (error: Error) => void = () => undefined
    const { unmount } = renderLoadable(() =>
      useLoadable(
        'info',
        () =>
          new Promise((_, fail) => {
            reject = fail
          }),
        [],
        metricsTelemetry,
      ),
    )
    unmount()
    reject(new Error('late'))
    await Promise.resolve()
    expect(series('portal_drafting_screen_loads_total')).toEqual([])
  })

  it('counts a failed screen load as error', async () => {
    await inShell()
    const { result } = renderLoadable(() => useLoadable('approval', async () => {
      throw new NetworkError(false, 'req-1')
    }, [], metricsTelemetry))
    await waitFor(() => expect(result.current.failed).toBe(true))
    expect(
      series('portal_drafting_screen_loads_total').some((l) => l.includes('screen="approval"') && l.includes('outcome="error"')),
    ).toBe(true)
  })
})
