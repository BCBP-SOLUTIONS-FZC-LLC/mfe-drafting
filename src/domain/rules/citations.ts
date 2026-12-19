import type { VerdictCitation } from '../entities/generation'

/**
 * The chunks a claim's "View sources" opens. An unsupported or gap claim has no source; a miscited one opens the
 * corrected chunks, if R&G named any (spec: corrected citations are labelled "citation corrected").
 */
export function claimChunks(c: VerdictCitation): { ids: readonly string[]; corrected: boolean } {
  const corrected = c.outcome === 'miscited' && (c.correctedChunkIds?.length ?? 0) > 0
  const ids = c.outcome === 'unsupported' || c.outcome === 'gap' ? [] : corrected ? c.correctedChunkIds! : c.citedChunkIds
  return { ids, corrected }
}
