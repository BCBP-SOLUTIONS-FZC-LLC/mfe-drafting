import type { SearchRequest, SearchResult } from '../../domain/entities/search'

/**
 * R-1: search. Never cached. Resolves for 200 and 206 (`degraded`); rejects with a ProblemError
 * (403 GRANT_LEVEL_INSUFFICIENT, 404 COLLECTION_NOT_FOUND, 503 RETRIEVAL_FAILED, ...).
 */
export interface Search {
  run(req: SearchRequest, o: { signal: AbortSignal }): Promise<SearchResult>
}
