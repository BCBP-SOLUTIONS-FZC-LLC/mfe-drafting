import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it } from 'vitest'
import { caseOfQuery, fixtureSearch, SEARCH_CASES } from '../../../src/infrastructure/fixtures/search'

const run = (query: string) => fixtureSearch().run({ query, scope: { collectionTypes: ['tenant'] } }, { signal: new AbortController().signal })

describe('fixture search', () => {
  it('picks the case by a word in the query', () => {
    expect(SEARCH_CASES).toHaveLength(6)
    expect(caseOfQuery('anything')).toBe('results')
    expect(caseOfQuery('An INSUFFICIENT one')).toBe('insufficient')
  })

  it('finds ranked results by default', async () => {
    const r = await run('delivery')
    expect(r).toMatchObject({ degraded: false, retrievalSetId: 'rs-1', verdict: { kind: 'sufficient' } })
    expect(r.chunks.length).toBeGreaterThan(1)
  })

  it('has an insufficient case with one weak match', async () => {
    const r = await run('insufficient')
    expect(r.verdict.kind).toBe('insufficient')
    expect(r.chunks).toHaveLength(1)
  })

  it('has a degraded case with a marker', async () => {
    expect(await run('degraded')).toMatchObject({ degraded: true, degradationMarkers: [{ stage: 'embed' }] })
  })

  it('has a no indexed documents case', async () => {
    expect(await run('nodocs')).toMatchObject({ chunks: [], verdict: { reason: 'no_indexed_documents' } })
  })

  it('has a refinement case that echoes the user\'s words, with a new id each time', async () => {
    const port = fixtureSearch()
    const req = { query: 'refine me', scope: { collectionTypes: ['tenant' as const] } }
    const o = { signal: new AbortController().signal }
    expect((await port.run(req, o)).refinement).toMatchObject({ refinementId: 'ref-1', outcome: 'success', originalQuery: 'refine me' })
    expect((await port.run(req, o)).refinement?.refinementId).toBe('ref-2')
  })

  it('rejects with 503 RETRIEVAL_FAILED', async () => {
    const err = await run('unavailable').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ProblemError)
    expect(err).toMatchObject({ status: 503, errorCode: 'RETRIEVAL_FAILED' })
  })
})
