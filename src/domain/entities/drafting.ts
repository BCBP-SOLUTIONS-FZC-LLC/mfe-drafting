import type { AiProvenance } from './generation'

export type EvidenceGrade = 'A' | 'B' | 'C' | 'Weak' | 'Ungraded'

export type SectionMode = 'draft' | 'review'

export type SourceDoc = {
  id: string
  name: string
  page: number
  confidence: EvidenceGrade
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
  grade: EvidenceGrade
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
}

export type ApprovalRecord = {
  id: string
  deliverableName: string
  grade: EvidenceGrade
  supportedClaims: number
  openComments: number
  openGaps: number
  hash: string
  signatureAvailable: boolean
  /** Set when approve-and-sign completes in this session. */
  signed: boolean
}

export type GenerationSection = {
  id: string
  name: string
  status: 'done' | 'running' | 'pending'
  grade?: EvidenceGrade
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
}

export type GenerationJob = {
  id: string
  title: string
  status: 'awaiting_outline' | 'running' | 'suspended' | 'complete'
  progress: number
  currentStage: string
  outline: string[]
  sections: GenerationSection[]
  quotaExhausted?: boolean
}
