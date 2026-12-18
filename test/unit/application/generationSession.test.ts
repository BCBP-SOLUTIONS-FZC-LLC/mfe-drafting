import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ArtefactContent } from '../../../src/application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../../src/application/ports/generationStream'
import { GenerationSession, type GenerationRequest, type GenerationResult } from '../../../src/application/use-cases/generation'
import type { VerdictFrame } from '../../../src/domain/entities/generation'
import { fixtureGenerationStream, type Scenario } from '../../../src/infrastructure/fixtures/generationStream'

const problem = (status: number, ext: Record<string, unknown> = {}) =>
  new ProblemError({ type: 'x', title: 'T', status, extensions: ext })

const DRAFT: GenerationRequest = {
  kind: 'draft',
  body: {
    tenderId: 't1', tenderSectionRef: 'methodology', sectionType: 'methodology', userPrompt: 'p',
    scope: { tenderId: 't1', collectionTypes: ['tender'] }, requestedMode: 'assistance',
  },
}
const ANSWER: GenerationRequest = { kind: 'answer', body: { question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' } }
const REGEN: GenerationRequest = { kind: 'regenerate', artefactId: 'a1', ref: 'methodology', body: { baseVersionId: 'av-1' } }

const verdict = (over: Partial<VerdictFrame> = {}): VerdictFrame => ({
  artefactId: 'a1', generationId: 'g1', versionNo: 2, citations: [],
  groundedness: { supported: 0, unsupported: 0, miscited: 0, gaps: 0, tiersRun: [] },
  completeness: { verdict: 'complete', missedItems: [] }, evidenceTier: 'SUPPORTED',
  eligibility: { clamped: false }, degradationMarkers: [], ...over,
})

function stub(over: Partial<GenerationStream>): GenerationStream {
  const empty = async () => (async function* (): AsyncGenerator<StreamEvent> {})()
  return {
    answer: empty, draft: empty, regenerateSection: empty,
    resolveFactConflict: async () => ({ proceeds: true, flaggedSectionIds: [] }),
    ...over,
  }
}

function session(scenario: Scenario, content?: ArtefactContent) {
  let n = 0
  const finished: [string, GenerationResult][] = []
  const s = new GenerationSession(fixtureGenerationStream({ scenario: () => scenario, delayMs: 0 }), {
    newKey: () => `k${(n += 1)}`,
    onFinished: (k, r) => finished.push([k, r]),
    ...(content ? { content } : {}),
  })
  return { s, finished }
}

describe('GenerationSession', () => {
  afterEach(() => vi.useRealTimers())

  it('runs idle -> verified, reports it, and ignores a second start while a stream is open', async () => {
    const { s, finished } = session('supported')
    const seen: string[] = []
    s.subscribe(() => seen.push(s.getState().status))
    const first = s.start(DRAFT)
    void s.start(DRAFT)
    await first
    expect(s.getState()).toMatchObject({ status: 'verified', textState: 'ready' })
    expect(seen[0]).toBe('connecting')
    expect(seen).toContain('phase1')
    expect(finished).toEqual([['draft', 'verified']])
    s.reset()
    expect(s.getState().status).toBe('idle')
  })

  it('supports the answer and regenerate kinds', async () => {
    const { s } = session('supported')
    await s.start(ANSWER)
    expect(s.getState().status).toBe('verified')
    await s.start(REGEN)
    expect(s.getState().status).toBe('verified')
  })

  it('does nothing for retry, replay, stop or resolve with no request', async () => {
    const { s } = session('normal')
    await s.retry()
    await s.replay()
    s.stop()
    await expect(s.resolveFactConflict('dismiss')).resolves.toEqual({ ok: false })
    expect(s.getState().status).toBe('idle')
  })

  it('reuses the key on replay and takes a new key on retry', async () => {
    const keys: string[] = []
    const port = stub({
      draft: async (_b, o) => {
        keys.push(o.idempotencyKey)
        return (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'draft', frame: { delta: 'a', citationRefs: [] } } })()
      },
    })
    let n = 0
    const s = new GenerationSession(port, { newKey: () => `k${(n += 1)}` })
    await s.start(DRAFT)
    expect(s.getState()).toMatchObject({ status: 'unverified', reason: 'dropped', text: 'a' })
    await s.replay()
    await s.retry()
    expect(keys).toEqual(['k1', 'k1', 'k2'])
  })

  it('reports a drop, then reads the stored text (A-9) for the replayed verdict', async () => {
    const read = vi.fn(async () => 'Stored full text')
    const { s, finished } = session('drop', { read })
    await s.start(DRAFT)
    expect(s.getState()).toMatchObject({ status: 'unverified', reason: 'dropped', text: 'The proposed implementation approach follows a phased ' })
    await s.replay()
    expect(read).toHaveBeenCalledWith('art-1', 'methodology', 1, expect.anything())
    // The partial text is replaced by the stored text, never shown under a verified badge.
    expect(s.getState()).toMatchObject({ status: 'verified', text: 'Stored full text', textState: 'ready', verdict: { replay: true } })
    expect(finished.map((f) => f[1])).toEqual(['dropped', 'verified'])
  })

  it.each([
    ['no content reader', undefined, ANSWER],
    ['an answer (no section to read)', { read: async () => 'x' }, ANSWER],
  ])('leaves a replayed verdict without text: %s', async (_n, content, req) => {
    const { s } = session('drop', content)
    await s.start(req)
    await s.replay()
    expect(s.getState()).toMatchObject({ status: 'verified', text: '', textState: 'unavailable' })
  })

  it('reads A-9 with the section version number, not the artefact version (a second draft)', async () => {
    const read = vi.fn(async () => 'Stored')
    const replayed = verdict({ replay: true, versionNo: 1, sectionVersionNo: 2 })
    const t = new GenerationSession(stub({
      draft: async () => (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'verdict', frame: replayed } })(),
    }), { newKey: () => 'k1', content: { read } })
    await t.start(DRAFT)
    expect(read).toHaveBeenLastCalledWith('a1', 'methodology', 2, expect.anything())
  })

  it('reads A-9 for a replayed regeneration with its own ref and the section number', async () => {
    const read = vi.fn(async () => 'Stored')
    const replayed = verdict({ replay: true, versionNo: undefined, sectionVersionNo: 3 })
    const s = new GenerationSession(stub({
      regenerateSection: async () => (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'verdict', frame: replayed } })(),
    }), { newKey: () => 'k1', content: { read } })
    await s.start(REGEN)
    expect(read).toHaveBeenCalledWith('a1', 'methodology', 3, expect.anything())
    expect(s.getState()).toMatchObject({ status: 'verified', text: 'Stored', textState: 'ready' })
  })

  it('never falls back to the artefact version for A-9: no section number, no read', async () => {
    const read = vi.fn(async () => 'x')
    const replayed = verdict({ replay: true, versionNo: 2 })
    for (const [req, method] of [[REGEN, 'regenerateSection'], [DRAFT, 'draft']] as const) {
      const s = new GenerationSession(stub({
        [method]: async () => (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'verdict', frame: replayed } })(),
      }), { newKey: () => 'k1', content: { read } })
      await s.start(req)
      expect(s.getState()).toMatchObject({ status: 'verified', text: '', textState: 'unavailable' })
    }
    expect(read).not.toHaveBeenCalled()
  })

  it('marks the text unavailable when A-9 fails or returns nothing, and loading in between', async () => {
    let release!: (v: string) => void
    const slow: ArtefactContent = { read: () => new Promise((r) => { release = r }) }
    const a = session('drop', slow)
    await a.s.start(DRAFT)
    const replay = a.s.replay()
    await vi.waitFor(() => expect(a.s.getState()).toMatchObject({ textState: 'loading' }))
    release('')
    await replay
    expect(a.s.getState()).toMatchObject({ textState: 'unavailable' })

    const b = session('drop', { read: async () => { throw new Error('404') } })
    await b.s.start(DRAFT)
    await b.s.replay()
    expect(b.s.getState()).toMatchObject({ textState: 'unavailable' })
  })

  it('a reset while the stored text loads leaves the session idle', async () => {
    let release!: (v: string) => void
    const { s } = session('drop', { read: () => new Promise((r) => { release = r }) })
    await s.start(DRAFT)
    const replay = s.replay()
    await vi.waitFor(() => expect(s.getState()).toMatchObject({ textState: 'loading' }))
    s.reset()
    release('late')
    await replay
    expect(s.getState().status).toBe('idle')
  })

  it('treats a non-problem failure before the first byte as no response', async () => {
    const finished: string[] = []
    const s = new GenerationSession(stub({ draft: () => Promise.reject(new Error('offline')) }), { onFinished: (_k, r) => finished.push(r) })
    await s.start(DRAFT)
    expect(s.getState()).toEqual({ status: 'failed-before-start' })
    expect(finished).toEqual(['failed'])
  })

  it('stops with the text kept and reports it', async () => {
    vi.useFakeTimers()
    const finished: string[] = []
    const s = new GenerationSession(fixtureGenerationStream({ scenario: () => 'normal', delayMs: 100 }), { onFinished: (_k, r) => finished.push(r) })
    const run = s.start(DRAFT)
    await vi.advanceTimersByTimeAsync(250)
    s.stop()
    await vi.advanceTimersByTimeAsync(1000)
    await run
    expect(s.getState()).toMatchObject({ status: 'unverified', reason: 'stopped' })
    expect(finished).toEqual(['stopped'])
    s.stop()
  })

  it('backs off 2, 4 then 8 s while the first request is still generating, then gives up', async () => {
    vi.useFakeTimers()
    let calls = 0
    const port = stub({
      draft: async () => {
        calls += 1
        if (calls === 1) return (async function* (): AsyncGenerator<StreamEvent> { throw new Error('drop') })()
        throw problem(409, { generationId: 'g1' })
      },
    })
    const s = new GenerationSession(port, { maxWaitMs: 14_000 })
    await s.start(DRAFT)
    const replay = s.replay()
    await vi.advanceTimersByTimeAsync(0)
    expect(s.getState()).toMatchObject({ status: 'unverified', waiting: true })
    expect(s.active).toBe(true)
    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(4000)
    await vi.advanceTimersByTimeAsync(8000)
    await replay
    expect(calls).toBe(5)
    expect(s.getState()).toMatchObject({ status: 'failed-before-start' })
  })

  it('does not back off for a 409 that is not in flight', async () => {
    const s = new GenerationSession(stub({ draft: () => Promise.reject(problem(409)) }))
    await s.start(DRAFT)
    await s.replay()
    expect(s.getState()).toMatchObject({ status: 'failed-before-start' })
  })

  it('ignores a reset that lands before the stream opens', async () => {
    const { s } = session('normal')
    const run = s.start(DRAFT)
    s.reset()
    await run
    expect(s.getState().status).toBe('idle')
  })

  it('stops waiting when reset during a backoff', async () => {
    vi.useFakeTimers()
    let calls = 0
    const port = stub({
      draft: async () => {
        calls += 1
        if (calls === 1) return (async function* (): AsyncGenerator<StreamEvent> { throw new Error('drop') })()
        throw problem(409, { generation_id: 'g1' })
      },
    })
    const s = new GenerationSession(port)
    await s.start(DRAFT)
    const replay = s.replay()
    await vi.advanceTimersByTimeAsync(0)
    s.reset()
    await vi.advanceTimersByTimeAsync(5000)
    await replay
    expect(calls).toBe(2)
    expect(s.getState().status).toBe('idle')
  })

  it('does not replay while the state is not a drop', async () => {
    const { s, finished } = session('errorFrame')
    await s.start(DRAFT)
    expect(s.getState()).toMatchObject({ status: 'unverified', reason: 'error' })
    await s.replay()
    await s.retry()
    expect(s.getState()).toMatchObject({ status: 'unverified', reason: 'error' })
    expect(finished[0]).toEqual(['draft', 'error'])
  })

  it('reports a refusal', async () => {
    const { s, finished } = session('refusal')
    await s.start(ANSWER)
    expect(s.getState()).toMatchObject({ status: 'refused' })
    expect(finished).toEqual([['answer', 'refused']])
  })

  describe('fact conflicts (A-7)', () => {
    const conflict = verdict({
      factConflict: { conflictId: 'fc', factKey: 'k', establishedValue: 'a', instructionValue: 'b', choices: ['keep_established', 'update_fact', 'dismiss'] },
    })
    const withConflict = (resolve: GenerationStream['resolveFactConflict'], calls: { regen: number }) =>
      new GenerationSession(
        stub({
          regenerateSection: async () => {
            calls.regen += 1
            return (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'verdict', frame: calls.regen === 1 ? conflict : verdict() } })()
          },
          resolveFactConflict: resolve,
        }),
      )

    it('regenerates as a new request after keep or update, and reports flagged sections', async () => {
      const calls = { regen: 0 }
      const resolve = vi.fn(async () => ({ proceeds: true, flaggedSectionIds: ['s2'] }))
      const s = withConflict(resolve, calls)
      await s.start(REGEN)
      expect(s.getState()).toMatchObject({ verdict: { factConflict: { conflictId: 'fc' } } })
      await expect(s.resolveFactConflict('update_fact')).resolves.toEqual({ ok: true, flaggedSectionIds: ['s2'] })
      expect(resolve).toHaveBeenCalledWith('a1', 'methodology', { conflictId: 'fc', resolution: 'update_fact' }, expect.anything())
      expect(calls.regen).toBe(2)
      expect(s.getState()).toMatchObject({ status: 'verified' })
    })

    it('dismiss (or a conflict that does not proceed) closes it and changes nothing', async () => {
      const calls = { regen: 0 }
      const s = withConflict(async () => ({ proceeds: false, flaggedSectionIds: [] }), calls)
      await s.start(REGEN)
      await s.resolveFactConflict('dismiss')
      expect(calls.regen).toBe(1)
      expect((s.getState() as { verdict: VerdictFrame }).verdict.factConflict).toBeUndefined()
    })

    it('returns the problem when it cannot be resolved', async () => {
      const calls = { regen: 0 }
      const s = withConflict(() => Promise.reject(problem(409, {})), calls)
      await s.start(REGEN)
      const out = await s.resolveFactConflict('dismiss')
      expect(out).toMatchObject({ ok: false, problem: { status: 409 } })
      const t = withConflict(() => Promise.reject(new Error('net')), { regen: 0 })
      await t.start(REGEN)
      await expect(t.resolveFactConflict('dismiss')).resolves.toEqual({ ok: false })
    })

    it('refuses to resolve when there is no conflict to resolve', async () => {
      const { s } = session('supported')
      await s.start(REGEN)
      await expect(s.resolveFactConflict('dismiss')).resolves.toEqual({ ok: false })
    })
  })

  describe('a late result after reset or stop is ignored', () => {
    const gate = () => {
      let open!: () => void
      const wait = new Promise<void>((r) => { open = r })
      return { wait, open }
    }

    it('an open that fails after a reset', async () => {
      const g = gate()
      const s = new GenerationSession(stub({ draft: async () => { await g.wait; throw problem(500) } }))
      const run = s.start(DRAFT)
      s.reset()
      g.open()
      await run
      expect(s.getState().status).toBe('idle')
    })

    it('frames that arrive after a reset, a stream that ends after it, and one that throws after it', async () => {
      for (const how of ['frame', 'end', 'throw'] as const) {
        const g = gate()
        const finished: string[] = []
        const s = new GenerationSession(
          stub({
            draft: async () =>
              (async function* (): AsyncGenerator<StreamEvent> {
                await g.wait
                if (how === 'throw') throw new Error('late')
                if (how === 'frame') yield { kind: 'draft', frame: { delta: 'late', citationRefs: [] } }
              })(),
          }),
          { onFinished: (_k, r) => finished.push(r) },
        )
        const run = s.start(DRAFT)
        await vi.waitFor(() => expect(s.getState().status).toBe('blocking'))
        s.reset()
        g.open()
        await run
        expect(s.getState().status).toBe('idle')
        expect(finished).toEqual([])
      }
    })

    it('a reset during the replay wait and during the backoff sleep', async () => {
      vi.useFakeTimers()
      let calls = 0
      const s = new GenerationSession(
        stub({
          draft: async () => {
            calls += 1
            if (calls === 1) return (async function* (): AsyncGenerator<StreamEvent> { throw new Error('drop') })()
            throw problem(409, { generationId: 'g' })
          },
        }),
        { backoffMs: [1000], maxWaitMs: 5000 },
      )
      await s.start(DRAFT)
      const replay = s.replay()
      await vi.advanceTimersByTimeAsync(1000)
      await vi.advanceTimersByTimeAsync(1000)
      s.reset()
      await vi.advanceTimersByTimeAsync(10_000)
      await replay
      expect(s.getState().status).toBe('idle')
    })
  })

  it('a stop before any stream is open does nothing', () => {
    const { s } = session('normal')
    s.stop()
    expect(s.getState().status).toBe('idle')
  })
})
