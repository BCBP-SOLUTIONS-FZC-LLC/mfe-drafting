// R-5 for the fixture adapter. The chunk ids match the fixture verdict's `citationMap` and citations.
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { RetrievalSets } from '../../application/ports/retrievalSets'
import type { RetrievalSet, SourceChunk } from '../../domain/entities/sources'

const chunk = (n: number, over: Partial<SourceChunk> = {}): SourceChunk => ({
  chunkId: `ch-${n}`,
  rank: n,
  documentId: `doc-${n}`,
  documentTitle: n === 1 ? 'Master Services Agreement' : n === 2 ? 'Security Policy' : 'Delivery Playbook',
  documentVersion: 2,
  headingPath: '3 › 3.4 Access',
  clauseRef: `3.4.${n}`,
  documentRole: 'requirements',
  language: 'en',
  excerpt: `Fixture excerpt ${n}: the supplier shall deliver in phases and report progress monthly.`,
  excerptIsTranslation: false,
  collectionId: 'col-tender',
  collectionWeight: 1,
  purged: false,
  ...over,
})

const base: Omit<RetrievalSet, 'id' | 'chunks'> = {
  tenderId: 'tender-1',
  artefactId: 'art-1',
  verdict: { kind: 'sufficient', degradationMarkers: [], valuesProvisional: false },
  clamped: false,
  purgedChunkIds: [],
  details: { grantLevelApplied: 'search', domainProfileVersion: 'dp-1', languagePackVersion: 'lp-1', profileSource: 'tenant', rerankerRan: true },
}

export const FIXTURE_SETS: Record<string, RetrievalSet> = {
  'rs-1': {
    ...base,
    id: 'rs-1',
    chunks: [
      chunk(1),
      chunk(2, { excerptIsTranslation: true, language: 'de', collectionId: 'col-history', collectionWeight: 0.6 }),
      chunk(7, { documentRole: 'reference' }),
    ],
  },
  'rs-purged': { ...base, id: 'rs-purged', chunks: [chunk(1, { purged: true, excerpt: '' }), chunk(2)], purgedChunkIds: ['ch-1'] },
  'rs-clamped': {
    ...base,
    id: 'rs-clamped',
    verdict: { kind: 'insufficient', reason: 'few_matches', degradationMarkers: [{ stage: 'embed', reason: 'quota_refused', appliedFallback: 'lexical_only' }], valuesProvisional: true },
    clamped: true,
    chunks: [chunk(1)],
  },
  'rs-empty': { ...base, id: 'rs-empty', verdict: { kind: 'failed', reason: 'no_matches', degradationMarkers: [], valuesProvisional: false }, chunks: [] },
}

export function fixtureRetrievalSets(): RetrievalSets {
  return {
    get: (id) => {
      const set = FIXTURE_SETS[id]
      if (set) return Promise.resolve(set)
      return Promise.reject(
        new ProblemError({ type: 'https://errors.example/retrieval_set_not_found', title: 'Not found', status: 404, errorCode: 'RETRIEVAL_SET_NOT_FOUND', extensions: {} }),
      )
    },
  }
}
