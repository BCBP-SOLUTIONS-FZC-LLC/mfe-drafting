// A long-form generation run as W-2 returns it (LLM spec §2.5). The status, the section state and the evidence
// tier are three vocabularies: they are never merged, and none of them is Tender's review state.
import type { EvidenceTier } from './generation'
import type { OutlineSection, OutlineState, RunFailureReason, RunStage, RunStatus, SectionState } from './drafting'

export type CoherenceVerdict = 'not_computed' | 'consistent' | 'conflicted'
export const COHERENCE_VERDICTS: readonly CoherenceVerdict[] = ['not_computed', 'consistent', 'conflicted']

export type RunProgress = { total: number; complete: number; gap: number; failed: number }

export type RunOutline = {
  state: OutlineState
  /** Sent back with W-3 and W-4; a stale one is a 409. Absent before the first outline exists. */
  version?: number
  sections: readonly OutlineSection[]
  readyAt?: string
  gateExpiresAt?: string
}

/** One W-2 section row. The row has no type or foundation flag: those come from the outline and from A-4. */
export type RunSection = {
  ref: string
  sectionId: string
  state: SectionState
  evidenceTier?: EvidenceTier
  gapReason?: string
  /** A section's failure reason is read as one of the nine run reasons; anything else reads as `internal`. */
  failureReason?: string
  flaggedForReview: boolean
  /** A-9's `{no}`: the SECTION version number, never the artefact's. */
  sectionVersionNo?: number
  sectionVersionId?: string
  retrievalSetId?: string
}

export type Run = {
  generationId: string
  artefactId: string
  status: RunStatus
  currentStage?: RunStage
  failureReason?: RunFailureReason
  failedAtStage?: string
  progress: RunProgress
  outline: RunOutline
  /** In document order. */
  sections: readonly RunSection[]
  /** Fact key to value, as the foundation sections fixed them. The keys are data: never case-mapped. */
  establishedFacts: Readonly<Record<string, string>>
  coherence: { verdict: CoherenceVerdict; computedAt?: string }
  /** True when access changed mid-run and later sections saw fewer sources. */
  scopeNarrowed: boolean
  origin: string
}

/** The 202 of W-3, W-4, W-5 and W-7: the workflow status after the signal. */
export type RunSignal = { generationId: string; artefactId: string; status: string; outlineState: string; outlineVersion?: number }

/** The 202 (or 200 on a replay) of A-5: the run the regeneration started. */
export type RunHandle = {
  generationId: string
  artefactId: string
  status: string
  domainProfileVersion?: string
  languagePackVersion?: string
  clamped: boolean
  clampReason?: string
}

export type Recipient = { kind: 'user' | 'department'; id: string }

/** The `llm.<Type>` events of the Workflow Stream Gateway that this screen listens to (asyncapi `llm-generation-events`). */
export const RUN_EVENT_TYPES = [
  'GenerationStarted',
  'GenerationProgressed',
  'OutlineReady',
  'SectionCompleted',
  'GenerationGapReported',
  'GenerationSuspended',
  'GenerationCompleted',
  'GenerationFailed',
  'GenerationCancelled',
  'ArtefactRegenerated',
  'ExtractionCompleted',
] as const
export type RunEventType = (typeof RUN_EVENT_TYPES)[number]

/** The parts of an event's payload the screen reads. Every event is only a hint to read W-2 again. */
export type RunEvent = {
  type: RunEventType
  generationId?: string
  artefactId?: string
  /** GenerationProgressed only: orders the stage transitions of one run. */
  progressSeq?: number
  /** ArtefactRegenerated and GenerationCompleted: the document version minted. */
  artefactVersionId?: string
}
