import type { AiProvenance, EvidenceTier } from './generation'

// Evidence is one four-value tier (SUPPORTED, PARTIAL, INSUFFICIENT, NOT_COMPUTED), never a letter grade
// (LLM spec §2.3, C-4). Completeness is separate. A source is ranked, not graded (C-5).

export type SectionMode = 'draft' | 'review'

export type SourceDoc = {
  id: string
  name: string
  page: number
  /** Position in the retrieval set. R&G grades claims and outputs, not sources. */
  rank: number
  quote: string
  whySelected: string
}

export type ReviewComment = {
  id: string
  author: string
  body: string
  status: 'open' | 'resolved'
  at: string
}

export type UnsupportedClaim = {
  id: string
  text: string
  /** open shows the claim; removed and accepted leave the unsupported box. */
  disposition?: 'open' | 'removed' | 'accepted'
}

export type GapMarker = {
  id: string
  title: string
  requirement: string
  disposition?: 'open' | 'ignored' | 'requested'
}

export type SectionWorkspace = {
  id: string
  /** Tender's identifiers for the Section, which R&G needs to draft it (LLM spec §5.1). */
  tenderId: string
  tenderSectionRef: string
  sectionType: string
  /** Set when the text in the Section came from an AI generation (LLM-UX-4); Tender stores it with the version. */
  aiProvenance?: AiProvenance
  tenderTitle: string
  deliverableName: string
  sectionName: string
  evidenceTier: EvidenceTier
  version: number
  latestVersion: number
  slaDays: number
  role: string
  requiredFactsComplete: number
  requiredFactsTotal: number
  completeness: number
  unsupportedCount: number
  openGaps: number
  /** Section title rendered in the workspace. Each section has its own. */
  heading: string
  /** Body paragraphs. Insert As Draft appends one. */
  paragraphs: string[]
  /** The version the editor is showing. Saving an older version opens the conflict dialog. */
  viewingVersion: number
  reviewStatus: 'draft' | 'in_review' | 'decided'
  reviewDecision?: string
  bodyHtml: string
  sources: SourceDoc[]
  comments: ReviewComment[]
  unsupportedClaims: UnsupportedClaim[]
  gaps: GapMarker[]
  /** Tender's generation eligibility of the Section (LLM spec §2.4). Absent reads as GENERATABLE. */
  eligibility?: SectionEligibility
  /** Why a PARTIALLY_GENERATABLE Section is clamped to assisted mode. */
  eligibilityReason?: string
  /** True once a person edited the text after an AI insert: the "Drafted by AI" chip then goes (LLM-UX-15). */
  aiEdited?: boolean
  /** The tender is closed: the Section is read-only ("Archived - tender closed"). */
  tenderClosed?: boolean
}

export type SectionEligibility = 'GENERATABLE' | 'PARTIALLY_GENERATABLE' | 'NOT_GENERATABLE'

export type ApprovalRecord = {
  id: string
  deliverableName: string
  evidenceTier: EvidenceTier
  supportedClaims: number
  openComments: number
  openGaps: number
  hash: string
  signatureAvailable: boolean
  /** Set when approve-and-sign completes in this session. */
  signed: boolean
  /** The R&G artefact behind the Deliverable, when Tender has linked one: the evidence summary reads its sections. */
  artefactId?: string
}

/** Run status as W-2 returns it (LLM spec §2.5). Eight values, never mixed with section state or evidence tier. */
export const RUN_STATUSES = [
  'pending', 'outline_building', 'awaiting_outline_approval', 'generating', 'suspended', 'complete', 'failed', 'cancelled',
] as const
export type RunStatus = (typeof RUN_STATUSES)[number]

export const RUN_FAILURE_REASONS = [
  'scope_revoked', 'quota_exhausted', 'inference_unavailable', 'residency_capacity', 'artefact_store_unwritable',
  'gate_expired', 'schema_violation', 'tenant_suspended', 'internal',
] as const
export type RunFailureReason = (typeof RUN_FAILURE_REASONS)[number]

export type RunStage = 'outline' | 'stage1' | 'stage2' | 'coherence' | 'extract'

export type OutlineState = 'none' | 'building' | 'ready' | 'approved' | 'revising'

export const RUN_STAGES = ['outline', 'stage1', 'stage2', 'coherence', 'extract'] as const satisfies readonly RunStage[]
export const OUTLINE_STATES = ['none', 'building', 'ready', 'approved', 'revising'] as const satisfies readonly OutlineState[]

/** One entry of the pinned Domain Profile's skeleton. The ref is stable; the type names the section type. */
export type OutlineSection = { ref: string; type: string }

export type Outline = {
  state: OutlineState
  /** Increments on each edit and resubmit; approve and edit both send it, a stale one is a 409. */
  version: number
  sections: OutlineSection[]
  /** When the approval gate closes (ISO 8601). Present while the outline is ready. */
  gateExpiresAt?: string
}

/** A section's generation state, distinct from Tender's review state and from the evidence tier. */
export const SECTION_STATES = ['pending', 'generating', 'complete', 'gap', 'failed'] as const
export type SectionState = (typeof SECTION_STATES)[number]

export type GenerationSection = {
  id: string
  name: string
  state: SectionState
  /** Only a complete section has a tier. */
  evidenceTier?: EvidenceTier
  /** A complete section that a fact update touched (A-7 update_fact). */
  flaggedForReview?: boolean
  gapReason?: string
  failureReason?: RunFailureReason
  progress?: number
  sources?: number
  claimsVerified?: number
}

export type DraftingSnapshot = {
  sections: SectionWorkspace[]
  jobs: GenerationJob[]
  approvals: ApprovalRecord[]
}

export type SectionSummary = {
  id: string
  name: string
  deliverable: string
  mode: SectionMode
  tenderId: string
  tenderSectionRef: string
}

export type SaveResult = 'saved' | 'conflict' | 'missing'

export type NotificationItem = {
  id: string
  sectionId: string
  sectionName: string
  author: string
  body: string
}

export type DraftingInfo = {
  unreadNotifications: number
  items: NotificationItem[]
  /** G4 drafting preference, read-only here. ASSUMED: a fixture value until the IAM profile read is wired (LLM-FE-Q?). */
  draftingPreference?: string
}

export type GenerationJob = {
  id: string
  /** The tender the run belongs to: the generation run route is under it (`/tenders/:tenderId/generations/:id`). */
  tenderId?: string
  title: string
  status: RunStatus
  /** Set when status is failed or suspended (quota_exhausted, tenant_suspended). */
  failureReason?: RunFailureReason
  progress: number
  currentStage: RunStage
  outline: Outline
  sections: GenerationSection[]
}
