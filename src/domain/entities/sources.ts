// A retrieval set (R&G R-5): the ranked chunks a generation was grounded on (LLM spec §7.3, §7.4).
// camelCase here; the adapter maps the wire's snake_case.

export type RetrievalVerdictKind = 'sufficient' | 'insufficient' | 'failed'

export type SourceChunk = {
  chunkId: string
  rank: number
  documentId?: string
  documentTitle: string
  documentVersion?: number
  /** One string on the wire (for example "3 › 3.4 Access"). */
  headingPath?: string
  clauseRef?: string
  documentRole?: string
  language?: string
  /** About 240 characters, sentence-snapped. Text, never HTML. */
  excerpt: string
  excerptIsTranslation: boolean
  collectionId?: string
  /** Below 1 means the collection is weighted lower. */
  collectionWeight?: number
  /** The source was deleted after the set was made. */
  purged: boolean
  rerankScore?: number
  fusedScore?: number
}

export type RetrievalSet = {
  id: string
  tenderId?: string
  artefactId?: string
  verdict: {
    kind: RetrievalVerdictKind
    reason?: string
    degradationMarkers: readonly { stage?: string; reason?: string; appliedFallback?: string }[]
    valuesProvisional: boolean
  }
  chunks: readonly SourceChunk[]
  /** The caller's access was lower than the set's, so some sources were hidden. */
  clamped: boolean
  purgedChunkIds: readonly string[]
  details: {
    grantLevelApplied?: string
    domainProfileVersion?: string
    languagePackVersion?: string
    profileSource?: string
    rerankerRan?: boolean
  }
}
