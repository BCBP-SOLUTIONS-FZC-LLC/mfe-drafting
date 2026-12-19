import { act, renderHook } from '@testing-library/react'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeTelemetry } from '../../fixtures/platform'
import { createDependencies } from '../../../src/app/providers/dependencies'
import type { Runs } from '../../../src/application/ports/runs'
import type { RunStatus } from '../../../src/domain/entities/drafting'
import type { Run } from '../../../src/domain/entities/run'
import { scriptedRunEvents } from '../../../src/infrastructure/fixtures/runEvents'
import { DependenciesProvider } from '../../../src/presentation/dependencies'
import { REFOCUS_REFETCH_MS, useRun } from '../../../src/presentation/features/useRun'

const run = (status: RunStatus): Run => ({
  generationId: 'g-1',
  artefactId: 'a-1',
  status,
  progress: { total: 0, complete: 0, gap: 0, failed: 0 },
  outline: { state: 'approved', version: 1, sections: [] },
  sections: [],
  establishedFacts: {},
  coherence: { verdict: 'not_computed' },
  scopeNarrowed: false,
  origin: 'original',
})
const problem = (status: number, errorCode: string) => new ProblemError({ type: 'x', title: 'x', status, errorCode, extensions: {} })

type Script = (n: number) => Run | Error
function harness(script: Script) {
  const calls: number[] = []
  const get = vi.fn(async () => {
    calls.push(Date.now())
    const out = script(calls.length)
    if (out instanceof Error) throw out
    return out
  })
  const runs = { get } as unknown as Runs
  const events = scriptedRunEvents()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DependenciesProvider value={createDependencies({ runs, runEvents: events.source })}>{children}</DependenciesProvider>
  )
  const hook = renderHook(() => useRun('g-1'), { wrapper })
  return { get, events, hook }
}

const setVisibility = (state: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('useRun polling (fake timers)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    setVisibility('visible')
    vi.useRealTimers()
  })
  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

  it('reads at once, then every 5 s while generating', async () => {
    const { get, hook } = harness(() => run('generating'))
    await tick(0)
    expect(get).toHaveBeenCalledTimes(1)
    expect(hook.result.current.run?.status).toBe('generating')
    await tick(4_999)
    expect(get).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(get).toHaveBeenCalledTimes(2)
    await tick(5_000)
    expect(get).toHaveBeenCalledTimes(3)
  })

  it.each(['pending', 'outline_building'] as const)('polls a %s run every 5 s', async (s) => {
    const { get } = harness(() => run(s))
    await tick(10_000)
    expect(get).toHaveBeenCalledTimes(3)
  })

  it.each(['awaiting_outline_approval', 'suspended'] as const)('polls a %s run every 30 s', async (s) => {
    const { get } = harness(() => run(s))
    await tick(29_999)
    expect(get).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it.each(['complete', 'failed', 'cancelled'] as const)('stops once the run is %s', async (s) => {
    const { get } = harness(() => run(s))
    await tick(120_000)
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('stops by itself when generating turns complete', async () => {
    const { get } = harness((n) => run(n < 3 ? 'generating' : 'complete'))
    await tick(60_000)
    expect(get).toHaveBeenCalledTimes(3)
  })

  it('pauses fast polling while the page is hidden and reads again when it comes back', async () => {
    const { get } = harness(() => run('generating'))
    await tick(0)
    setVisibility('hidden')
    await tick(30_000)
    expect(get).toHaveBeenCalledTimes(1)
    setVisibility('visible')
    await tick(0)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('does not read on return for a run that has ended', async () => {
    const { get } = harness(() => run('complete'))
    await tick(0)
    setVisibility('hidden')
    setVisibility('visible')
    await tick(0)
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('asks for the artefact again when the page returns after a minute', async () => {
    const { hook } = harness(() => run('generating'))
    await tick(0)
    const before = hook.result.current.revision
    setVisibility('hidden')
    await tick(REFOCUS_REFETCH_MS)
    setVisibility('visible')
    await tick(0)
    expect(hook.result.current.revision).toBe(before + 1)
    setVisibility('hidden')
    await tick(1_000)
    setVisibility('visible')
    await tick(0)
    expect(hook.result.current.revision).toBe(before + 1)
  })

  it('backs off to 30 s on 503 WORKFLOW_ENGINE_UNAVAILABLE, keeps the last run, and recovers to 5 s', async () => {
    const { get, hook } = harness((n) => (n === 2 ? problem(503, 'WORKFLOW_ENGINE_UNAVAILABLE') : run('generating')))
    await tick(0)
    await tick(5_000)
    expect(get).toHaveBeenCalledTimes(2)
    expect(hook.result.current.error).toBeInstanceOf(ProblemError)
    expect(hook.result.current.run?.status).toBe('generating')
    await tick(29_999)
    expect(get).toHaveBeenCalledTimes(2)
    await tick(1)
    expect(get).toHaveBeenCalledTimes(3)
    expect(hook.result.current.error).toBeUndefined()
    await tick(5_000)
    expect(get).toHaveBeenCalledTimes(4)
  })

  it('retries a first read that failed in 30 s', async () => {
    const { get, hook } = harness((n) => (n === 1 ? new Error('offline') : run('generating')))
    await tick(0)
    expect(hook.result.current.run).toBeUndefined()
    expect(hook.result.current.error).toBeInstanceOf(Error)
    await tick(30_000)
    expect(get).toHaveBeenCalledTimes(2)
    expect(hook.result.current.run?.status).toBe('generating')
  })

  it.each([403, 404])('treats a %i as an answer and stops polling', async (status) => {
    const { get, hook } = harness(() => problem(status, 'ARTEFACT_NOT_FOUND'))
    await tick(120_000)
    expect(get).toHaveBeenCalledTimes(1)
    expect(hook.result.current.error).toBeInstanceOf(ProblemError)
    hook.result.current.refetch()
    await tick(0)
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('reads again on refetch, and once more when one arrives mid-read', async () => {
    let release: (() => void) | undefined
    let first = true
    const get = vi.fn(async () => {
      if (first) {
        first = false
        await new Promise<void>((r) => (release = r))
      }
      return run('generating')
    })
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DependenciesProvider value={createDependencies({ runs: { get } as unknown as Runs })}>{children}</DependenciesProvider>
    )
    const { result } = renderHook(() => useRun('g-1'), { wrapper })
    await tick(0)
    result.current.refetch()
    result.current.refetch()
    expect(get).toHaveBeenCalledTimes(1)
    release?.()
    await tick(0)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('reads W-2 again on each accepted event, drops stale progress and duplicate completions, and on resync', async () => {
    const { get, events, hook } = harness(() => run('generating'))
    await tick(0)
    expect(events.subscribers).toBe(1)
    expect(get).toHaveBeenCalledTimes(1)

    events.emit({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq: 2 })
    await tick(0)
    expect(get).toHaveBeenCalledTimes(2)
    events.emit({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq: 2 })
    events.emit({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq: 1 })
    events.emit({ type: 'SectionCompleted', artefactId: 'other' })
    await tick(0)
    expect(get).toHaveBeenCalledTimes(2)

    events.emit({ type: 'ArtefactRegenerated', artefactId: 'a-1', artefactVersionId: 'v-1' })
    events.emit({ type: 'GenerationCompleted', generationId: 'g-1', artefactId: 'a-1', artefactVersionId: 'v-1' })
    await tick(0)
    expect(get).toHaveBeenCalledTimes(3)
    const revision = hook.result.current.revision
    events.resync()
    await tick(0)
    expect(get).toHaveBeenCalledTimes(4)
    expect(hook.result.current.revision).toBe(revision + 1)
  })

  it('subscribes once per artefact and lets go on unmount', async () => {
    const { get, events, hook } = harness(() => run('generating'))
    await tick(5_000)
    expect(events.subscribers).toBe(1)
    hook.unmount()
    expect(events.subscribers).toBe(0)
    await tick(60_000)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('works on polling alone when the event source is the no-op one', async () => {
    const get = vi.fn(async () => run('generating'))
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DependenciesProvider value={createDependencies({ runs: { get } as unknown as Runs })}>{children}</DependenciesProvider>
    )
    renderHook(() => useRun('g-1'), { wrapper })
    await tick(10_000)
    expect(get).toHaveBeenCalledTimes(3)
  })
})

describe('useNow', () => {
  it('reads the clock again every interval', async () => {
    const { useNow } = await import('../../../src/presentation/features/useNow')
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T00:00:00Z'))
    const { result } = renderHook(() => useNow(1_000))
    const first = result.current
    await act(() => vi.advanceTimersByTimeAsync(3_000))
    expect(result.current - first).toBe(3_000)
    vi.useRealTimers()
  })
})

describe('useRun telemetry (screen "run")', () => {
  it('counts the first read as initial and a later one as refresh; a 404 is an answer, a 503 an error', async () => {
    const telemetry = fakeTelemetry()
    const { screenLoadFinished } = telemetry
    const outcomes: (Run | Error)[] = [run('generating'), problem(503, 'WORKFLOW_ENGINE_UNAVAILABLE'), problem(404, 'GENERATION_NOT_FOUND')]
    const get = vi.fn(async () => {
      const out = outcomes.shift()!
      if (out instanceof Error) throw out
      return out
    })
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DependenciesProvider value={createDependencies({ runs: { get } as unknown as Runs, runEvents: scriptedRunEvents().source, telemetry })}>
        {children}
      </DependenciesProvider>
    )
    vi.useFakeTimers()
    const { result } = renderHook(() => useRun('g-1'), { wrapper })
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(screenLoadFinished).toHaveBeenLastCalledWith(expect.objectContaining({ screen: 'run', trigger: 'initial', outcome: 'success' }))
    await act(async () => { result.current.refetch(); await vi.advanceTimersByTimeAsync(0) })
    expect(screenLoadFinished).toHaveBeenLastCalledWith(expect.objectContaining({ screen: 'run', trigger: 'refresh', outcome: 'error' }))
    await act(async () => { result.current.refetch(); await vi.advanceTimersByTimeAsync(0) })
    expect(screenLoadFinished).toHaveBeenLastCalledWith(expect.objectContaining({ screen: 'run', trigger: 'refresh', outcome: 'success' }))
    vi.useRealTimers()
  })
})
