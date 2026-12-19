import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { mockApiAsync } from '../../fixtures/api'
import { describe, expect, it } from 'vitest'
import { httpSearch, toSearchResult } from '../../../src/infrastructure/api/search.http'
import { startPlatform } from '../../fixtures/platform'

const chunk = (n: number) => ({
  chunk_id: `ch-${n}`, rank: n, document_id: `d${n}`, document_title: `Doc ${n}`, document_version: 2,
  heading_path: '1 › 1.1', clause_ref: '1.1', document_role: 'requirements', language: 'en', excerpt: 'Text',
  excerpt_is_translation: false, collection_id: 'c1', collection_weight: 1, purged: false, rerank_score: 0.9, fused_score: 0.4,
})
const body = (over: object = {}) => ({
  verdict: { retrieval_set_id: 'rs-9', verdict: 'sufficient', verdict_reason: null, widened_retry_of: null, values_provisional: false, degradation_markers: [] },
  chunks: [chunk(2), chunk(1), { rank: 5 }],
  refinement: null,
  applied_profile: { source: 'tenant', values_provisional: false, candidate_depth: 50, rerank_in: 20, rerank_out: 8 },
  ...over,
})
const run = (req: Parameters<ReturnType<typeof httpSearch>['run']>[0]) =>
  httpSearch(createApiClient({ mfe: 'drafting' })).run(req, { signal: new AbortController().signal })
const REQ = { query: 'notice period', scope: { tenderId: 't1', collectionTypes: ['tender', 'tenant'] as const } }

describe('toSearchResult', () => {
  it('maps a 200: ranked chunks, the set id, no refinement', () => {
    const r = toSearchResult(body(), 200)
    expect(r).toMatchObject({ retrievalSetId: 'rs-9', degraded: false, refinement: undefined, degradationMarkers: [], verdict: { kind: 'sufficient', valuesProvisional: false } })
    expect(r.chunks.map((c) => c.chunkId)).toEqual(['ch-1', 'ch-2'])
    expect(r.chunks[0]).toMatchObject({ documentTitle: 'Doc 1', documentVersion: 2, clauseRef: '1.1' })
  })

  it('is degraded for a 206 or any marker, and defaults a marker\'s missing parts', () => {
    expect(toSearchResult(body(), 206).degraded).toBe(true)
    const r = toSearchResult(body({ verdict: { verdict: 'insufficient', verdict_reason: 'few', values_provisional: true, degradation_markers: [{ stage: 'embed', reason: 'r', applied_fallback: 'lexical_only' }, {}, 'x'] } }), 200)
    expect(r.degraded).toBe(true)
    expect(r.degradationMarkers).toEqual([{ stage: 'embed', reason: 'r', appliedFallback: 'lexical_only' }, { stage: '', reason: '', appliedFallback: '' }])
    expect(r.verdict).toEqual({ kind: 'insufficient', reason: 'few', valuesProvisional: true })
  })

  it('tolerates a verdict without markers', () => {
    expect(toSearchResult(body({ verdict: { verdict: 'sufficient' } }), 200)).toMatchObject({ degraded: false, retrievalSetId: undefined })
  })

  it('maps the refinement block', () => {
    const r = toSearchResult(body({ refinement: { refinement_id: 'rf-1', outcome: 'success', original_query: 'a', refined_query: 'b', intent: null, exact_terms: [] } }), 200)
    expect(r.refinement).toEqual({ refinementId: 'rf-1', outcome: 'success', originalQuery: 'a', refinedQuery: 'b' })
    expect(toSearchResult(body({ refinement: { refinement_id: 'rf-2' } }), 200).refinement).toEqual({ refinementId: 'rf-2', outcome: '', originalQuery: '', refinedQuery: undefined })
    expect(toSearchResult(body({ refinement: { outcome: 'success' } }), 200).refinement).toBeUndefined()
  })

  it.each([
    ['not an object', 'x'],
    ['no verdict', body({ verdict: undefined })],
    ['an unknown verdict', body({ verdict: { verdict: 'maybe' } })],
    ['no chunks', body({ chunks: undefined })],
  ])('refuses a wrong shape: %s', (_n, data) => {
    expect(() => toSearchResult(data, 200)).toThrow(NetworkError)
  })
})

describe('R-1 over the SDK client', () => {
  it('sends a snake_case body with no identity headers and maps a 200', async () => {
    startPlatform()
    let seen: { body: unknown; headers: Headers } | undefined
    mockApiAsync({
      'POST /v1/search': async (req) => {
        seen = { body: await req.json(), headers: req.headers }
        return Response.json(body())
      },
    })
    const r = await run({ ...REQ, sectionType: 'methodology', limit: 5, priorRefinement: { refinementId: 'rf-1', action: 'discarded' } })
    expect(r.chunks).toHaveLength(2)
    expect(seen?.body).toEqual({
      query: 'notice period',
      scope: { tender_id: 't1', collection_types: ['tender', 'tenant'] },
      section_type: 'methodology',
      limit: 5,
      prior_refinement: { refinement_id: 'rf-1', action: 'discarded' },
    })
    expect(seen?.headers.get('x-tenant-id')).toBeNull()
    expect(seen?.headers.get('x-user-id')).toBeNull()
  })

  it('omits tender_id when there is no tender', async () => {
    startPlatform()
    let sent: unknown
    mockApiAsync({ 'POST /v1/search': async (req) => ((sent = await req.json()), Response.json(body())) })
    await run({ query: 'q', scope: { collectionTypes: ['tenant', 'reference'] } })
    expect(sent).toEqual({ query: 'q', scope: { collection_types: ['tenant', 'reference'] } })
  })

  it('treats a 206 as a degraded result', async () => {
    startPlatform()
    mockApiAsync({ 'POST /v1/search': () => Response.json(body({ verdict: { verdict: 'sufficient', degradation_markers: [{ stage: 'rerank', reason: 'x', applied_fallback: 'fused_order' }] } }), { status: 206 }) })
    expect(await run(REQ)).toMatchObject({ degraded: true, degradationMarkers: [{ stage: 'rerank', appliedFallback: 'fused_order' }] })
  })

  it('does not cache: every call reaches R&G', async () => {
    startPlatform()
    let calls = 0
    mockApiAsync({ 'POST /v1/search': () => (calls += 1, Response.json(body())) })
    await run(REQ)
    await run(REQ)
    expect(calls).toBe(2)
  })

  it.each([
    [503, 'RETRIEVAL_FAILED'],
    [403, 'GRANT_LEVEL_INSUFFICIENT'],
    [404, 'COLLECTION_NOT_FOUND'],
    [400, 'VALIDATION_FAILED'],
  ])('keeps %s %s a ProblemError', async (status, errorCode) => {
    startPlatform()
    mockApiAsync({
      'POST /v1/search': () =>
        new Response(JSON.stringify({ type: 'about:blank', title: 'x', status, errorCode }), {
          status,
          headers: { 'content-type': 'application/problem+json' },
        }),
    })
    const err = await run(REQ).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ProblemError)
    expect((err as ProblemError).errorCode).toBe(errorCode)
  })
})
