import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import {  mockProblem, mockSse } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { mockApiAsync } from '../../fixtures/api'
import { describe, expect, it } from 'vitest'
import type { StreamEvent } from '../../../src/application/ports/generationStream'
import type { DraftRequest } from '../../../src/domain/entities/generation'
import { FIRST_BYTE_MS, camelize, httpArtefactContent, httpGenerationStream, snakeize } from '../../../src/infrastructure/api/generationStream.http'

const api = () => createApiClient({ mfe: 'drafting' })
const stream = () => httpGenerationStream(api())
const call = () => ({ idempotencyKey: 'k', signal: new AbortController().signal })
const BODY: DraftRequest = {
  tenderId: 't1', tenderSectionRef: 'methodology', sectionType: 'methodology', userPrompt: 'Improve',
  scope: { tenderId: 't1', collectionTypes: ['tender', 'tenant'] }, requestedMode: 'assistance',
}
const draft = (delta: string, refs: string[] = []) => ({ event: 'draft', data: JSON.stringify({ delta, citation_refs: refs }) })
const verdictFrame = (o: object = {}) => ({
  event: 'verdict',
  data: JSON.stringify({
    artefact_id: 'a', generation_id: 'g', evidence_tier: 'PARTIAL',
    citations: [{ claim_ordinal: 1, outcome: 'miscited', cited_chunk_ids: ['c1'], corrected_chunk_ids: ['c2'] }],
    completeness: { verdict: 'partial', missed_items: ['Retention period', { requirement: 'SLA' }, 7] },
    degradation_markers: [{ stage: 'embed', reason: 'r', applied_fallback: 'lexical_only' }], ...o,
  }),
})

async function collect(it: AsyncIterable<StreamEvent>) {
  const out: StreamEvent[] = []
  for await (const e of it) out.push(e)
  return out
}

describe('first-byte timeout', () => {
  it('is 45 s on R-3 and A-6 and left to the SDK default on R-2', async () => {
    const real = api()
    const seen: Record<string, unknown> = {}
    const spy = { ...real, stream: (m: never, path: string, o: Record<string, unknown>) => { seen[path] = o.firstByteTimeoutMs; return real.stream(m, path as never, o) } } as typeof real
    mockApiAsync({
      'POST /v1/answers': () => mockSse([verdictFrame()]),
      'POST /v1/sections/drafts': () => mockSse([verdictFrame()]),
      'POST /v1/artefacts/:id/sections/:ref/regenerate': () => mockSse([verdictFrame()]),
    })
    const s = httpGenerationStream(spy)
    await collect(await s.answer({ question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' }, call()))
    await collect(await s.draft(BODY, call()))
    await collect(await s.regenerateSection('a', 'r', { baseVersionId: 'v' }, call()))
    expect(seen).toEqual({
      '/v1/answers': undefined,
      '/v1/sections/drafts': 45_000,
      '/v1/artefacts/:id/sections/:ref/regenerate': 45_000,
    })
    expect(FIRST_BYTE_MS.answer).toBeUndefined()
  })
})

describe('verdict section number and citation map', () => {
  it('maps section_version_no and citation_map; null versions become undefined', async () => {
    mockApiAsync({
      'POST /v1/artefacts/:id/sections/:ref/regenerate': () =>
        mockSse([verdictFrame({ version_no: null, section_version_no: 3, citation_map: { 'c-07': 'ch_9', 'c-08': 5 } })]),
    })
    const [e] = await collect(await stream().regenerateSection('a', 'r', { baseVersionId: 'v' }, call()))
    expect(e).toMatchObject({ frame: { versionNo: undefined, sectionVersionNo: 3, citationMap: { 'c-07': 'ch_9' } } })
    expect((e as { frame: { citationMap: object } }).frame.citationMap).not.toHaveProperty('c-08')
  })

  it('leaves both undefined when R&G has not shipped them', async () => {
    mockApiAsync({ 'POST /v1/sections/drafts': () => mockSse([verdictFrame({ version_no: 1, citation_map: 'x' })]) })
    const [e] = await collect(await stream().draft(BODY, call()))
    expect(e).toMatchObject({ frame: { versionNo: 1, sectionVersionNo: undefined, citationMap: undefined } })
  })
})

describe('httpGenerationStream', () => {
  it('maps draft and verdict frames to camelCase and ends after the verdict', async () => {
    mockApiAsync({
      'POST /v1/sections/drafts': () =>
        mockSse([{ comment: 'heartbeat' }, draft('Hi ', ['c-01']), draft('there'), verdictFrame(), draft('ignored')]),
    })
    const events = await collect(await stream().draft(BODY, call()))
    expect(events.map((e) => e.kind)).toEqual(['draft', 'draft', 'verdict'])
    expect(events[0]).toMatchObject({ frame: { delta: 'Hi ', citationRefs: ['c-01'] } })
    expect(events[2]).toMatchObject({
      frame: {
        artefactId: 'a',
        evidenceTier: 'PARTIAL',
        citations: [{ claimOrdinal: 1, outcome: 'miscited', correctedChunkIds: ['c2'] }],
        completeness: { verdict: 'partial', missedItems: ['Retention period', 'SLA'] },
        degradationMarkers: [{ appliedFallback: 'lexical_only' }],
        eligibility: { clamped: false },
        groundedness: { supported: 0, tiersRun: [] },
      },
    })
  })

  it('sends the request in snake_case with the idempotency key', async () => {
    let sent: { body: unknown; key: string | null } | undefined
    mockApiAsync({
      'POST /v1/sections/drafts': (req) => {
        sent = { body: undefined, key: req.headers.get('Idempotency-Key') }
        void req.clone().json().then((b) => { sent!.body = b })
        return mockSse([verdictFrame()])
      },
    })
    await collect(await stream().draft(BODY, call()))
    await new Promise((r) => setTimeout(r, 0))
    expect(sent?.key).toBe('k')
    expect(sent?.body).toEqual({
      tender_id: 't1', tender_section_ref: 'methodology', section_type: 'methodology', user_prompt: 'Improve',
      scope: { tender_id: 't1', collection_types: ['tender', 'tenant'] }, requested_mode: 'assistance',
    })
  })

  it('sends A-6 with base_version_id, instruction and review_context in snake_case', async () => {
    let body: unknown
    mockApiAsync({
      'POST /v1/artefacts/:id/sections/:ref/regenerate': async (req) => {
        body = await req.clone().json()
        return mockSse([verdictFrame()])
      },
    })
    const reviewContext = { comments: [{ author: 'Sarah J.', body: 'Add evidence', at: '2026-11-02T09:12:00Z' }] }
    await collect(await stream().regenerateSection('a1', 'methodology', { baseVersionId: 'av-1', instruction: 'Tighten', reviewContext }, { signal: new AbortController().signal }))
    expect(body).toEqual({ base_version_id: 'av-1', instruction: 'Tighten', review_context: reviewContext })
  })

  it('fills defaults for sparse frames and ignores unknown events', async () => {
    mockApiAsync({
      'POST /v1/answers': () => mockSse([{ event: 'future', data: '{}' }, { event: 'draft', data: '{}' }, { event: 'verdict', data: '{}' }]),
    })
    const events = await collect(await stream().answer({ question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' }, call()))
    expect(events[0]).toMatchObject({ frame: { delta: '', citationRefs: [] } })
    expect(events[1]).toMatchObject({ frame: { evidenceTier: 'NOT_COMPUTED', citations: [], completeness: { verdict: 'not_computed', missedItems: [] } } })
  })

  it('reads a fact conflict, with choices as strings or objects', async () => {
    const fc = { conflict_id: 'fc', fact_key: 'k', established_value: 'a', instruction_value: 'b', choices: ['keep_established', { resolution: 'dismiss' }, {}] }
    mockApiAsync({ 'POST /v1/artefacts/:id/sections/:ref/regenerate': () => mockSse([verdictFrame({ fact_conflict: fc })]) })
    const events = await collect(await stream().regenerateSection('a1', 's1', { baseVersionId: 'av' }, { signal: new AbortController().signal }))
    expect(events[0]).toMatchObject({ frame: { factConflict: { conflictId: 'fc', factKey: 'k', choices: ['keep_established', 'dismiss'] } } })
  })

  it('reads missed items given as objects, and a fact conflict with no choices', async () => {
    mockApiAsync({
      'POST /v1/answers': () =>
        mockSse([verdictFrame({ completeness: { verdict: 'partial', missed_items: [{ description: 'D' }, { name: 'N' }, { other: 1 }] }, fact_conflict: { conflict_id: 'fc' }, groundedness: { supported: 3 } })]),
    })
    const events = await collect(await stream().answer({ question: 'q', scope: { collectionTypes: [] }, requestedMode: 'assistance' }, call()))
    expect(events[0]).toMatchObject({
      frame: { completeness: { missedItems: ['D', 'N'] }, factConflict: { conflictId: 'fc', choices: [] }, groundedness: { supported: 3, unsupported: 0 } },
    })
  })

  it('leaves factConflict unset when the verdict has none', async () => {
    mockApiAsync({ 'POST /v1/answers': () => mockSse([verdictFrame()]) })
    const events = await collect(await stream().answer({ question: 'q', scope: { collectionTypes: [] }, requestedMode: 'assistance' }, call()))
    expect((events[0] as { frame: { factConflict?: unknown } }).frame.factConflict).toBeUndefined()
  })

  it('yields an error frame as a problem and stops', async () => {
    const body = JSON.stringify({ type: 'x', title: 'Down', status: 503, error_code: 'INFERENCE_UNAVAILABLE' })
    mockApiAsync({ 'POST /v1/answers': () => mockSse([draft('a'), { event: 'error', data: body }]) })
    const events = await collect(await stream().answer({ question: 'q', scope: { collectionTypes: [] }, requestedMode: 'assistance' }, call()))
    expect(events[1]).toMatchObject({ kind: 'error', problem: { status: 503 } })
  })

  it('treats a malformed frame as a drop without logging its content', async () => {
    mockApiAsync({ 'POST /v1/sections/drafts': () => mockSse([{ event: 'draft', data: 'not json SECRET' }]) })
    await expect(collect(await stream().draft(BODY, call()))).rejects.toBeInstanceOf(NetworkError)
  })

  it('throws a NetworkError when the stream ends with neither verdict nor error', async () => {
    mockApiAsync({ 'POST /v1/sections/drafts': () => mockSse([draft('a')]) })
    await expect(collect(await stream().draft(BODY, call()))).rejects.toBeInstanceOf(NetworkError)
  })

  it('throws when the connection drops mid-stream', async () => {
    mockApiAsync({ 'POST /v1/sections/drafts': () => mockSse([draft('a'), draft('b')], { dropAfter: 1 }) })
    await expect(collect(await stream().draft(BODY, call()))).rejects.toBeDefined()
  })

  it('ends quietly when the caller aborts', async () => {
    mockApiAsync({ 'POST /v1/sections/drafts': () => mockSse([draft('a')]) })
    const c = new AbortController()
    const events = await stream().draft(BODY, { idempotencyKey: 'k', signal: c.signal })
    c.abort()
    await expect(collect(events)).resolves.toBeDefined()
  })

  it('rejects before the first byte with the problem', async () => {
    mockApiAsync({ 'POST /v1/answers': () => mockProblem({ status: 429, title: 'Quota', errorCode: 'QUOTA_EXHAUSTED' } as never) })
    await expect(stream().answer({ question: 'q', scope: { collectionTypes: [] }, requestedMode: 'assistance' }, call())).rejects.toBeInstanceOf(ProblemError)
  })

  it('regenerates a section with route params and no idempotency key', async () => {
    mockApiAsync({ 'POST /v1/artefacts/:id/sections/:ref/regenerate': () => mockSse([verdictFrame()]) })
    const events = await collect(await stream().regenerateSection('a1', 's1', { baseVersionId: 'av-1', instruction: 'x' }, { signal: new AbortController().signal }))
    expect(events[0]?.kind).toBe('verdict')
  })

  it('resolves a fact conflict (A-7) in snake_case', async () => {
    let body: unknown
    mockApiAsync({
      'POST /v1/artefacts/:id/sections/:ref/fact-conflict-resolution': (req) => {
        void req.clone().json().then((b) => { body = b })
        return Response.json({ proceeds: true, flagged_section_ids: ['s2'] })
      },
    })
    const out = await stream().resolveFactConflict('a1', 's1', { conflictId: 'fc', resolution: 'update_fact' }, { signal: new AbortController().signal })
    expect(out).toEqual({ proceeds: true, flaggedSectionIds: ['s2'] })
    await new Promise((r) => setTimeout(r, 0))
    expect(body).toEqual({ conflict_id: 'fc', resolution: 'update_fact' })
    mockApiAsync({ 'POST /v1/artefacts/:id/sections/:ref/fact-conflict-resolution': () => Response.json({}) })
    await expect(stream().resolveFactConflict('a1', 's1', { conflictId: 'fc', resolution: 'dismiss' }, { signal: new AbortController().signal })).resolves.toEqual({ proceeds: false, flaggedSectionIds: [] })
  })

  it('maps keys both ways but not values', () => {
    expect(camelize({ a_b: [{ c_d: 'x_y' }], e: 1 })).toEqual({ aB: [{ cD: 'x_y' }], e: 1 })
    expect(snakeize({ aB: [{ cD: 'xY' }], e: null })).toEqual({ a_b: [{ c_d: 'xY' }], e: null })
  })
})

describe('httpArtefactContent (A-9)', () => {
  const read = () => httpArtefactContent(api()).read('a1', 'methodology', 2, { signal: new AbortController().signal })
  const route = 'GET /v1/artefacts/:id/sections/:ref/versions/:version/content'

  it.each([
    ['{content}', () => Response.json({ content: 'Stored' }), 'Stored'],
    ['{text}', () => Response.json({ text: 'Alt' }), 'Alt'],
    ['a bare string', () => Response.json('Plain'), 'Plain'],
    ['an unknown shape', () => Response.json({ nope: 1 }), ''],
    ['null', () => Response.json(null), ''],
  ])('reads %s', async (_n, handler, expected) => {
    mockApiAsync({ [route]: handler })
    await expect(read()).resolves.toBe(expected)
  })
})

describe('R-2 prior_refinement', () => {
  it('goes on the wire as prior_refinement { refinement_id, action }', async () => {
    let sent: unknown
    mockApiAsync({ 'POST /v1/answers': async (req) => ((sent = await req.json()), mockSse([verdictFrame()])) })
    await collect(
      await stream().answer(
        { question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance', priorRefinement: { refinementId: 'rf-1', action: 'edited' } },
        call(),
      ),
    )
    expect(sent).toMatchObject({ prior_refinement: { refinement_id: 'rf-1', action: 'edited' } })
  })
})
