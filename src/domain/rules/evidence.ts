import type { CompletenessVerdict } from '../entities/artefact'
import type { DegradationMarker, EvidenceTier } from '../entities/generation'

// Evidence rules (LLM spec §2.3). The tier is advisory: nothing here disables a control.

const ORDER: Record<EvidenceTier, number> = { NOT_COMPUTED: 0, INSUFFICIENT: 1, PARTIAL: 2, SUPPORTED: 3 }

/** Any value outside the four tiers reads as "Not graded", never as a grade (LLM-UX-2). */
export const normaliseTier = (v: unknown): EvidenceTier => (typeof v === 'string' && v in ORDER ? (v as EvidenceTier) : 'NOT_COMPUTED')

export type Rollup<T> = { tier: EvidenceTier; /** The section that produced the roll-up (the lowest), when there is one. */ lowest?: T }

/**
 * Document and Deliverable roll-up: the lowest section tier; any NOT_COMPUTED section makes the whole roll-up
 * NOT_COMPUTED (AOB-2). With no graded sections there is nothing to roll up: NOT_COMPUTED, never green.
 */
export function rollupTier<T>(sections: readonly T[], tierOf: (s: T) => EvidenceTier | undefined): Rollup<T> {
  let lowest: T | undefined
  let lowestRank = Infinity
  for (const s of sections) {
    const tier = normaliseTier(tierOf(s))
    if (ORDER[tier] < lowestRank) {
      lowest = s
      lowestRank = ORDER[tier]
    }
  }
  if (lowest === undefined) return { tier: 'NOT_COMPUTED' }
  return { tier: normaliseTier(tierOf(lowest)), lowest }
}

/** "11 of 12 claims supported": supported over all claims. Never a percentage. */
export function claimsFraction(g: { supported: number; unsupported: number; miscited: number; gaps: number }): { supported: number; total: number } {
  return { supported: g.supported, total: g.supported + g.unsupported + g.miscited + g.gaps }
}

export const COMPLETENESS_KEYS: Record<CompletenessVerdict, string> = {
  complete: 'completeness.complete',
  partial: 'completeness.partial',
  insufficient: 'completeness.insufficient',
  not_computed: 'completeness.not_computed',
}

/** The i18n key of a degradation marker's detail line (spec §2.3 table); the UI never branches on `reason`. */
export function fallbackKey(m: DegradationMarker): string {
  const pair = `${m.stage}:${m.appliedFallback}`
  switch (pair) {
    case 'embed:lexical_only':
    case 'dense_search:lexical_only':
      return 'quality.lexicalOnly'
    case 'lexical_search:dense_only':
      return 'quality.denseOnly'
    case 'rerank:fused_order':
      return 'quality.fusedOrder'
    case 'refine:raw_query':
      return 'quality.rawQuery'
    case 'refine_instruction:raw_instruction':
      return 'quality.rawInstruction'
    case 'pack:platform_default':
      return 'quality.platformDefault'
    case 'draft:text_as_received':
      // `truncated` is the one reason the UI branches on.
      return m.reason === 'truncated' ? 'quality.truncated' : 'quality.other'
    default:
      return 'quality.other'
  }
}
