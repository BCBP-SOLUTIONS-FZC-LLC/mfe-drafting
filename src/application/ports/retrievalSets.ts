import type { RetrievalSet } from '../../domain/entities/sources'

/** R-5: one retrieval set. Rejects with a ProblemError (404 RETRIEVAL_SET_NOT_FOUND, 503 SCOPE_STORE_UNAVAILABLE, ...). */
export interface RetrievalSets {
  get(id: string, o: { signal: AbortSignal }): Promise<RetrievalSet>
}
