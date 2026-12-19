// Search (R&G R-1, LLM spec §5.5): ranked excerpts without an answer. camelCase here; the adapter maps the wire.
import type { DegradationMarker, PriorRefinement, Scope } from './generation'
import type { RetrievalVerdictKind, SourceChunk } from './sources'

export const MAX_QUERY = 4000

export type SearchRequest = {
  /** At most 4,000 characters. */
  query: string
  scope: Scope
  sectionType?: string
  limit?: number
  priorRefinement?: PriorRefinement
}

/** The `refinement` block: R&G may rewrite the query. Shown only when `outcome` is `success`. */
export type SearchRefinement = {
  refinementId: string
  outcome: string
  originalQuery: string
  refinedQuery?: string
}

export type SearchResult = {
  /** R-5 id of this search's set, when R&G sent one: "See what was found" opens C9b. */
  retrievalSetId?: string
  verdict: { kind: RetrievalVerdictKind; reason?: string; valuesProvisional: boolean }
  chunks: readonly SourceChunk[]
  degradationMarkers: readonly DegradationMarker[]
  /** True for a 206 or any degradation marker. */
  degraded: boolean
  refinement?: SearchRefinement
}
