// The AI generation contract, as R&G streams it (LLM spec §2.2, §5). Frames and requests are camelCase
// here; the adapters map the wire's snake_case, never a component.

export type EvidenceTier = 'SUPPORTED' | 'PARTIAL' | 'INSUFFICIENT' | 'NOT_COMPUTED'

export type DraftFrame = { delta: string; citationRefs: readonly string[] }

export type CitationOutcome = 'supported' | 'unsupported' | 'miscited' | 'gap'

export type VerdictCitation = {
  claimOrdinal: number
  outcome: CitationOutcome
  citedChunkIds: readonly string[]
  correctedChunkIds?: readonly string[]
  tierDecided?: string
}

export type DegradationMarker = { stage: string; reason: string; appliedFallback: string }

export type FactResolution = 'keep_established' | 'update_fact' | 'dismiss'

export type FactConflict = {
  conflictId: string
  factKey: string
  establishedValue: string
  establishedBySectionId?: string
  instructionValue: string
  choices: readonly FactResolution[]
}

export type VerdictFrame = {
  artefactId: string
  generationId: string
  artefactVersionId?: string
  /** The artefact's version. Absent (`null` on the wire) on A-6. Not the section version: that is `sectionVersionNo`. */
  versionNo?: number
  /** The SECTION version number, A-9's `{no}`. Counts separately from `versionNo`. Absent until R&G ships it. */
  sectionVersionNo?: number
  /** Phase-1 marker (`c-07`) to the chunk id it stood for. Absent for older versions and long-form sections. */
  citationMap?: Readonly<Record<string, string>>
  retrievalSetId?: string
  citations: readonly VerdictCitation[]
  groundedness: { supported: number; unsupported: number; miscited: number; gaps: number; tiersRun: readonly string[] }
  completeness: { verdict: 'complete' | 'partial' | 'insufficient' | 'not_computed'; missedItems: readonly string[] }
  evidenceTier: EvidenceTier
  eligibility: {
    state?: string
    requestedMode?: string
    effectiveMode?: string
    clamped: boolean
    clampReason?: string
    profileVersion?: string
  }
  degradationMarkers: readonly DegradationMarker[]
  delivery?: 'delivered' | 'disconnected' | 'not_applicable'
  disclaimerRef?: string
  refusal?: { reason: string }
  replay?: boolean
  sectionVersionId?: string
  /** Sent on A-6 only. */
  priorSectionVersionId?: string
  factConflict?: FactConflict
}

export type CollectionType = 'tender' | 'tenant' | 'reference'

export type Scope = { tenderId?: string; collectionTypes: readonly CollectionType[] }

/** What the user did with the previous query refinement (R-1, R-2 `prior_refinement`). */
export type PriorRefinement = { refinementId: string; action: 'accepted' | 'edited' | 'discarded' }

/** R-2 `POST /v1/answers`. `question` is at most 4,000 characters. */
export type AnswerRequest = { question: string; scope: Scope; requestedMode: 'assistance'; priorRefinement?: PriorRefinement }

/** R-3 `POST /v1/sections/drafts`. `userPrompt` is at most 8,000 characters. */
export type DraftRequest = {
  tenderId: string
  tenderSectionRef: string
  sectionType: string
  userPrompt: string
  scope: Scope
  requestedMode: 'assistance'
}

/** A-6 `POST /v1/artefacts/{id}/sections/{ref}/regenerate`. `baseVersionId` is the optimistic lock. */
export type RegenerateRequest = { baseVersionId: string; instruction?: string; reviewContext?: ReviewContext }

/**
 * A-6 `review_context`: the reviewer's open comments, as prompt input for that request only (REGEN-3). The swagger
 * types it as a free object (`additionalProperties: true`); the shape is provisional (LLD OQ-68, LLM-FE-Q1).
 */
export type ReviewContext = { comments: readonly { author: string; body: string; at?: string }[] }

export const MAX_QUESTION = 4000
export const MAX_PROMPT = 8000

/** What the drawer knows about the Section it was opened on (from Tender's Section read). */
export type SectionTarget = {
  tenderId: string
  tenderSectionRef: string
  sectionType: string
  /** The artefact behind the version shown, when the Section already holds AI text (enables Regenerate). */
  artefactId?: string
  baseVersionId?: string
  /** The Section's current text, quoted by "Improve with instruction" when it has no artefact version (R-3). */
  currentText?: string
}

/** The provenance Tender stores with an accepted AI version (LLM-UX-4). */
export type AiProvenance = { artefactId: string; artefactVersionId?: string }
