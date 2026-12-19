// R-1 for the fixture adapter. The case is picked by a word in the query, so a person running standalone (or a
// test) can reach every state: "insufficient", "degraded", "nodocs", "unavailable", "refine"; anything else
// finds ranked results. Chunk ids match the fixture retrieval sets so "See what was found" opens C9b.
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { Search } from '../../application/ports/search'
import type { SearchResult } from '../../domain/entities/search'
import type { SourceChunk } from '../../domain/entities/sources'
import { FIXTURE_SETS } from './retrievalSets'

export const SEARCH_CASES = ['results', 'insufficient', 'degraded', 'nodocs', 'unavailable', 'refine'] as const
export type SearchCase = (typeof SEARCH_CASES)[number]

export const caseOfQuery = (query: string): SearchCase => SEARCH_CASES.find((c) => c !== 'results' && query.toLowerCase().includes(c)) ?? 'results'

const chunks = (): readonly SourceChunk[] => FIXTURE_SETS['rs-1']!.chunks

const base: SearchResult = {
  retrievalSetId: 'rs-1',
  verdict: { kind: 'sufficient', valuesProvisional: false },
  chunks: chunks(),
  degradationMarkers: [],
  degraded: false,
}

export function fixtureSearch(): Search {
  let refinements = 0
  return {
    run(req) {
      const kind = caseOfQuery(req.query)
      switch (kind) {
        case 'unavailable':
          return Promise.reject(
            new ProblemError({ type: 'https://errors.example/retrieval_failed', title: 'Search failed', status: 503, errorCode: 'RETRIEVAL_FAILED', extensions: {} }),
          )
        case 'nodocs':
          return Promise.resolve({ ...base, retrievalSetId: 'rs-empty', verdict: { kind: 'insufficient', reason: 'no_indexed_documents', valuesProvisional: false }, chunks: [] })
        case 'insufficient':
          return Promise.resolve({ ...base, verdict: { kind: 'insufficient', reason: 'few_matches', valuesProvisional: false }, chunks: chunks().slice(0, 1) })
        case 'degraded':
          return Promise.resolve({
            ...base,
            degraded: true,
            degradationMarkers: [{ stage: 'embed', reason: 'quota_refused', appliedFallback: 'lexical_only' }],
          })
        case 'refine':
          return Promise.resolve({
            ...base,
            refinement: { refinementId: `ref-${(refinements += 1)}`, outcome: 'success', originalQuery: req.query, refinedQuery: 'service delivery phases and monthly progress reporting' },
          })
        default:
          return Promise.resolve(base)
      }
    },
  }
}
