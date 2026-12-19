import type { ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { RetrievalSets } from '../../application/ports/retrievalSets'
import type { RetrievalSet, RetrievalVerdictKind, SourceChunk } from '../../domain/entities/sources'

const obj = (v: unknown): Record<string, unknown> | undefined =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)
const KINDS: readonly RetrievalVerdictKind[] = ['sufficient', 'insufficient', 'failed']

export function toChunk(raw: unknown): SourceChunk | undefined {
  const c = obj(raw)
  const chunkId = str(c?.chunk_id)
  const rank = num(c?.rank)
  if (!c || !chunkId || rank === undefined) return undefined
  return {
    chunkId,
    rank,
    documentId: str(c.document_id),
    documentTitle: str(c.document_title) ?? '',
    documentVersion: num(c.document_version),
    headingPath: str(c.heading_path),
    clauseRef: str(c.clause_ref),
    documentRole: str(c.document_role),
    language: str(c.language),
    excerpt: typeof c.excerpt === 'string' ? c.excerpt : '',
    excerptIsTranslation: c.excerpt_is_translation === true,
    collectionId: str(c.collection_id),
    collectionWeight: num(c.collection_weight),
    purged: c.purged === true,
    rerankScore: num(c.rerank_score),
    fusedScore: num(c.fused_score),
  }
}

/** R-5's body to a RetrievalSet. Throws on a shape that is not one (the caller sees a failed load), never partial data. */
export function toRetrievalSet(data: unknown): RetrievalSet {
  const d = obj(data)
  const verdict = obj(d?.verdict)
  const id = str(d?.id)
  const kind = KINDS.find((k) => k === verdict?.verdict)
  if (!d || !id || !verdict || !kind || !Array.isArray(d.chunks)) throw new NetworkError(false, 'malformed-retrieval-set')
  const purges = Array.isArray(d.purges) ? d.purges : []
  return {
    id,
    tenderId: str(d.tender_id),
    artefactId: str(d.artefact_id),
    verdict: {
      kind,
      reason: str(verdict.verdict_reason),
      degradationMarkers: (Array.isArray(verdict.degradation_markers) ? verdict.degradation_markers : []).flatMap((m) => {
        const o = obj(m)
        return o ? [{ stage: str(o.stage), reason: str(o.reason), appliedFallback: str(o.applied_fallback) }] : []
      }),
      valuesProvisional: verdict.values_provisional === true,
    },
    chunks: d.chunks.flatMap((c) => toChunk(c) ?? []).sort((a, b) => a.rank - b.rank),
    clamped: d.grant_level_clamped === true,
    purgedChunkIds: purges.flatMap((p) => {
      const ids = obj(p)?.chunk_ids
      return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []
    }),
    details: {
      grantLevelApplied: str(d.grant_level_applied),
      domainProfileVersion: str(d.domain_profile_version),
      languagePackVersion: str(d.language_pack_version),
      profileSource: str(d.profile_source),
      rerankerRan: typeof d.reranker_ran === 'boolean' ? d.reranker_ran : undefined,
    },
  }
}

/** R-5 over the SDK ApiClient. Scope is re-resolved by R&G on every read: holding an id grants nothing. */
export function httpRetrievalSets(api: ApiClient): RetrievalSets {
  return {
    async get(id, o) {
      const res = await api.get<unknown>('/v1/retrieval-sets/:id', { params: { id }, signal: o.signal })
      return toRetrievalSet(res.data)
    },
  }
}
