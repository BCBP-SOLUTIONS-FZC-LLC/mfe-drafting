import type { AiProvenance } from '../entities/generation'
import type { RichNode } from '../entities/richText'
import type { ApprovalRecord, DraftingInfo, GenerationJob, SaveResult, SectionSummary, SectionWorkspace } from '../entities/drafting'

export type LoadOptions = { signal: AbortSignal }

/**
 * What drafting needs from outside the domain. The fixture repository implements it today.
 * An ApiClient repository replaces it in the composition root when the drafting API exists.
 */
export interface DraftingRepository {
  listSections(o: LoadOptions): Promise<readonly SectionSummary[]>
  getSection(id: string, o: LoadOptions): Promise<SectionWorkspace | null>
  listJobs(o: LoadOptions): Promise<readonly GenerationJob[]>
  getJob(id: string, o: LoadOptions): Promise<GenerationJob | null>
  getApproval(id: string, o: LoadOptions): Promise<ApprovalRecord | null>
  getInfo(o: LoadOptions): Promise<DraftingInfo>

  /** Synchronous session read, so a write can repaint without blanking the page. */
  currentSections(): readonly SectionSummary[]
  currentSection(id: string): SectionWorkspace | null
  currentJobs(): readonly GenerationJob[]
  currentJob(id: string): GenerationJob | null
  currentApproval(id: string): ApprovalRecord | null
  currentInfo(): DraftingInfo

  saveSection(id: string): SaveResult
  discardSection(id: string): void
  mergeSection(id: string): void
  setViewingVersion(id: string, version: number): void
  /** The author typed in the editor. The paragraphs are the whole body, empty ones included. */
  editBody(id: string, content: RichNode): void
  /** AI text was applied to a selected passage in the editor: record where it came from. */
  markPassage(id: string, provenance: AiProvenance): void
  insertParagraph(id: string, text: string, provenance?: AiProvenance): void
  /** Replace draft: the AI text becomes the body. Both write an unapproved version carrying the provenance. */
  replaceBody(id: string, text: string, provenance?: AiProvenance): void
  removeClaim(id: string, claimId: string): void
  acceptClaim(id: string, claimId: string): void
  ignoreGap(id: string, gapId: string): void
  requestGap(id: string, gapId: string): void
  addComment(id: string, author: string, body: string): void
  resolveComment(id: string, commentId: string): void
  submitForReview(id: string): void
  submitDecision(id: string, decision: string, comment: string): void
  approveOutline(id: string): GenerationJob | null
  signApproval(id: string): ApprovalRecord | null

  subscribe(listener: () => void): () => void
  reset(): void
}
