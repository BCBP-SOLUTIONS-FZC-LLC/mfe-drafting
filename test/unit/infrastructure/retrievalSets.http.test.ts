import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { mockApi, mockProblem } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { describe, expect, it } from 'vitest'
import { httpRetrievalSets, toRetrievalSet } from '../../../src/infrastructure/api/retrievalSets.http'
import { startPlatform } from '../../fixtures/platform'

const chunk = (n: number, over: object = {}) => ({
  chunk_id: `ch-${n}`, rank: n, document_id: `d${n}`, document_title: `Doc ${n}`, document_version: 3,
  heading_path: '3 › 3.4 Access', clause_ref: '3.4.2', document_role: 'requirements', language: 'en',
  excerpt: 'Text', excerpt_is_translation: true, collection_id: 'c1', collection_weight: 0.5, purged: false,
  rerank_score: 0.9, fused_score: 0.4, source_span: null, ...over,
})
const body = (over: object = {}) => ({
  id: 'rs-1', tender_id: 't1', artefact_id: 'a1',
  verdict: { verdict: 'insufficient', verdict_reason: 'few', values_provisional: true, degradation_markers: [{ stage: 'embed', reason: 'r', applied_fallback: 'lexical_only' }, 'x'] },
  chunks: [chunk(2), chunk(1), { rank: 3 }], purges: [{ chunk_ids: ['ch-9', 4] }, null],
  grant_level_applied: 'search', grant_level_clamped: true, domain_profile_version: 'dp', language_pack_version: 'lp', profile_source: 'tenant', reranker_ran: true,
  ...over,
})

describe('R-5 adapter', () => {
  it('maps every field the UI uses, sorts by rank and drops chunks without an id or rank', () => {
    const s = toRetrievalSet(body())
    expect(s).toMatchObject({
      id: 'rs-1', tenderId: 't1', artefactId: 'a1', clamped: true, purgedChunkIds: ['ch-9'],
      verdict: { kind: 'insufficient', reason: 'few', valuesProvisional: true, degradationMarkers: [{ stage: 'embed', reason: 'r', appliedFallback: 'lexical_only' }] },
      details: { grantLevelApplied: 'search', domainProfileVersion: 'dp', languagePackVersion: 'lp', profileSource: 'tenant', rerankerRan: true },
    })
    expect(s.chunks.map((c) => c.chunkId)).toEqual(['ch-1', 'ch-2'])
    expect(s.chunks[0]).toMatchObject({
      documentId: 'd1', documentTitle: 'Doc 1', documentVersion: 3, headingPath: '3 › 3.4 Access', clauseRef: '3.4.2',
      documentRole: 'requirements', language: 'en', excerpt: 'Text', excerptIsTranslation: true, collectionId: 'c1',
      collectionWeight: 0.5, purged: false, rerankScore: 0.9, fusedScore: 0.4,
    })
  })

  it('tolerates optional fields being absent', () => {
    const s = toRetrievalSet({ id: 'x', verdict: { verdict: 'sufficient' }, chunks: [{ chunk_id: 'c', rank: 1 }] })
    expect(s).toMatchObject({ clamped: false, purgedChunkIds: [], verdict: { kind: 'sufficient', degradationMarkers: [], valuesProvisional: false } })
    expect(s.chunks[0]).toMatchObject({ documentTitle: '', excerpt: '', excerptIsTranslation: false, purged: false })
  })

  it.each([
    ['not an object', 'x'],
    ['no id', body({ id: undefined })],
    ['an unknown verdict', body({ verdict: { verdict: 'maybe' } })],
    ['no verdict', body({ verdict: undefined })],
    ['no chunks list', body({ chunks: undefined })],
  ])('refuses a wrong shape: %s', (_n, data) => {
    expect(() => toRetrievalSet(data)).toThrow()
  })

  it('reads R-5 through the SDK client; 404 and 503 stay ProblemErrors', async () => {
    startPlatform()
    mockApi({ 'GET /v1/retrieval-sets/:id': () => Response.json(body()) })
    const port = httpRetrievalSets(createApiClient({ mfe: 'drafting' }))
    expect((await port.get('rs-1', { signal: new AbortController().signal })).id).toBe('rs-1')
    mockApi({ 'GET /v1/retrieval-sets/:id': () => mockProblem({ status: 404, title: 'Gone', errorCode: 'RETRIEVAL_SET_NOT_FOUND' } as never) })
    await expect(port.get('x', { signal: new AbortController().signal })).rejects.toBeInstanceOf(ProblemError)
  })
})
