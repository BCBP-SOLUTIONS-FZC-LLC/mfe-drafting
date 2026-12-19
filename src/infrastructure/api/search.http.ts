import type { ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { Search } from '../../application/ports/search'
import type { SearchRefinement, SearchResult } from '../../domain/entities/search'
import { snakeize } from './generationStream.http'
import { toChunk } from './retrievalSets.http'

const obj = (v: unknown): Record<string, unknown> | undefined =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

function toRefinement(raw: unknown): SearchRefinement | undefined {
  const r = obj(raw)
  const refinementId = str(r?.refinement_id)
  if (!r || !refinementId) return undefined
  return {
    refinementId,
    outcome: str(r.outcome) ?? '',
    originalQuery: str(r.original_query) ?? '',
    refinedQuery: str(r.refined_query),
  }
}

/** R-1's body (200 or 206) to a SearchResult. Throws on a shape that is not one, never partial data. */
export function toSearchResult(data: unknown, status: number): SearchResult {
  const d = obj(data)
  const verdict = obj(d?.verdict)
  const kind = verdict?.verdict
  if (!d || !verdict || (kind !== 'sufficient' && kind !== 'insufficient' && kind !== 'failed') || !Array.isArray(d.chunks)) {
    throw new NetworkError(false, 'malformed-search-response')
  }
  const degradationMarkers = (Array.isArray(verdict.degradation_markers) ? verdict.degradation_markers : []).flatMap((m) => {
    const o = obj(m)
    return o ? [{ stage: str(o.stage) ?? '', reason: str(o.reason) ?? '', appliedFallback: str(o.applied_fallback) ?? '' }] : []
  })
  return {
    retrievalSetId: str(verdict.retrieval_set_id),
    verdict: { kind, reason: str(verdict.verdict_reason), valuesProvisional: verdict.values_provisional === true },
    chunks: d.chunks.flatMap((c) => toChunk(c) ?? []).sort((a, b) => a.rank - b.rank),
    degradationMarkers,
    degraded: status === 206 || degradationMarkers.length > 0,
    refinement: toRefinement(d.refinement),
  }
}

/** R-1 over the SDK ApiClient. Never cached: every call goes to R&G. */
export function httpSearch(api: ApiClient): Search {
  return {
    async run(req, o) {
      const res = await api.post<unknown>('/v1/search', { body: snakeize(req), signal: o.signal })
      return toSearchResult(res.data, res.status)
    },
  }
}
