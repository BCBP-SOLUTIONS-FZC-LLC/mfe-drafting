// Session copy of the drafting fixtures. Writes update this snapshot for the rest of the tab.
// A reload starts from the fixtures again: there is no drafting API yet.
import type { AiProvenance } from '../../domain/entities/generation'
import { blockTexts, paragraphNode, type RichNode } from '../../domain/entities/richText'
import type { ApprovalRecord, DraftingSnapshot, GenerationJob, SectionWorkspace } from '../../domain/entities/drafting'
import type { DraftingRepository, LoadOptions } from '../../domain/repositories'
import { alignToLatest, openCommentFeed, splitParagraphs, toSectionSummary, versionConflict } from '../../domain/rules/section'
import { createSnapshot } from './snapshot'

function read<T>(o: LoadOptions, value: T): Promise<T> {
  return o.signal.aborted ? Promise.reject(o.signal.reason) : Promise.resolve(value)
}

type Body = Pick<SectionWorkspace, 'paragraphs' | 'content' | 'aiProvenance' | 'editedSinceCheck'>

export class FixtureDraftingRepository implements DraftingRepository {
  /** The body as last saved, kept for each Section with unsaved text, so Discard can restore it. */
  private readonly savedBodies = new Map<string, Body>()
  private snapshot: DraftingSnapshot = createSnapshot()
  private readonly listeners = new Set<() => void>()

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  reset(): void {
    this.savedBodies.clear()
    this.commit(createSnapshot())
  }

  private commit(next: DraftingSnapshot): void {
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  private updateSection(id: string, change: (section: SectionWorkspace) => SectionWorkspace): SectionWorkspace | null {
    const current = this.snapshot.sections.find((section) => section.id === id)
    if (!current) return null
    const next = change(structuredClone(current))
    this.commit({ ...this.snapshot, sections: this.snapshot.sections.map((section) => (section.id === id ? next : section)) })
    return next
  }

  private changeBody(id: string, change: (current: SectionWorkspace) => Body): void {
    this.updateSection(id, (current) => {
      if (!this.savedBodies.has(id)) {
        const { paragraphs, content, aiProvenance, editedSinceCheck } = current
        this.savedBodies.set(id, { paragraphs, content, aiProvenance, editedSinceCheck })
      }
      return { ...current, ...change(current), editedSinceCheck: true }
    })
  }

  currentSections() {
    return this.snapshot.sections.map(toSectionSummary)
  }

  currentSection(id: string) {
    return this.snapshot.sections.find((section) => section.id === id) ?? null
  }

  currentJobs() {
    return this.snapshot.jobs
  }

  currentJob(id: string) {
    return this.snapshot.jobs.find((job) => job.id === id) ?? null
  }

  currentApproval(id: string) {
    return this.snapshot.approvals.find((record) => record.id === id) ?? null
  }

  currentInfo() {
    return openCommentFeed(this.snapshot.sections)
  }

  listSections(o: LoadOptions) {
    return read(o, this.currentSections())
  }

  getSection(id: string, o: LoadOptions) {
    return read(o, this.currentSection(id))
  }

  listJobs(o: LoadOptions) {
    return read(o, this.currentJobs())
  }

  getJob(id: string, o: LoadOptions) {
    return read(o, this.currentJob(id))
  }

  getApproval(id: string, o: LoadOptions) {
    return read(o, this.currentApproval(id))
  }

  getInfo(o: LoadOptions) {
    return read(o, this.currentInfo())
  }

  saveSection(id: string) {
    const section = this.currentSection(id)
    if (!section) return 'missing' as const
    if (versionConflict(section)) return 'conflict' as const
    this.savedBodies.delete(id)
    this.updateSection(id, alignToLatest)
    return 'saved' as const
  }

  discardSection(id: string) {
    const saved = this.savedBodies.get(id)
    this.savedBodies.delete(id)
    this.updateSection(id, (current) => alignToLatest({ ...current, ...saved }))
  }

  mergeSection(id: string) {
    this.savedBodies.delete(id)
    this.updateSection(id, alignToLatest)
  }

  setViewingVersion(id: string, version: number) {
    this.updateSection(id, (current) => ({ ...current, viewingVersion: version }))
  }

  editBody(id: string, content: RichNode) {
    this.changeBody(id, () => ({ content, paragraphs: blockTexts(content) }))
  }

  markPassage(id: string, provenance: AiProvenance) {
    this.changeBody(id, (current) => ({ paragraphs: current.paragraphs, aiProvenance: provenance }))
  }

  insertParagraph(id: string, text: string, provenance?: AiProvenance) {
    this.changeBody(id, (current) => {
      const added = splitParagraphs(text)
      const { content } = current
      return {
        paragraphs: [...current.paragraphs, ...added],
        ...(content ? { content: { ...content, content: [...(content.content ?? []), ...added.map(paragraphNode)] } } : {}),
        ...(provenance ? { aiProvenance: provenance } : {}),
      }
    })
  }

  replaceBody(id: string, text: string, provenance?: AiProvenance) {
    this.changeBody(id, () => ({
      paragraphs: splitParagraphs(text),
      content: undefined,
      ...(provenance ? { aiProvenance: provenance } : {}),
    }))
  }

  removeClaim(id: string, claimId: string) {
    this.updateSection(id, (current) => ({
      ...current,
      unsupportedClaims: current.unsupportedClaims.map((claim) => (claim.id === claimId ? { ...claim, disposition: 'removed' as const } : claim)),
      unsupportedCount: Math.max(0, current.unsupportedCount - (current.unsupportedClaims.find((claim) => claim.id === claimId)?.disposition === 'open' ? 1 : 0)),
    }))
  }

  acceptClaim(id: string, claimId: string) {
    this.updateSection(id, (current) => ({
      ...current,
      unsupportedClaims: current.unsupportedClaims.map((claim) => (claim.id === claimId ? { ...claim, disposition: 'accepted' as const } : claim)),
      unsupportedCount: Math.max(0, current.unsupportedCount - (current.unsupportedClaims.find((claim) => claim.id === claimId)?.disposition === 'open' ? 1 : 0)),
    }))
  }

  ignoreGap(id: string, gapId: string) {
    this.updateSection(id, (current) => ({
      ...current,
      gaps: current.gaps.map((gap) => (gap.id === gapId ? { ...gap, disposition: 'ignored' as const } : gap)),
      openGaps: Math.max(0, current.openGaps - (current.gaps.find((gap) => gap.id === gapId)?.disposition === 'open' ? 1 : 0)),
    }))
  }

  requestGap(id: string, gapId: string) {
    this.updateSection(id, (current) => ({
      ...current,
      gaps: current.gaps.map((gap) => (gap.id === gapId ? { ...gap, disposition: 'requested' as const } : gap)),
    }))
  }

  addComment(id: string, author: string, body: string) {
    this.updateSection(id, (current) => ({
      ...current,
      comments: [...current.comments, { id: `c-${current.id}-${current.comments.length + 1}`, author, body, status: 'open' as const, at: new Date(0).toISOString() }],
    }))
  }

  resolveComment(id: string, commentId: string) {
    this.updateSection(id, (current) => ({
      ...current,
      comments: current.comments.map((comment) => (comment.id === commentId ? { ...comment, status: 'resolved' as const } : comment)),
    }))
  }

  submitForReview(id: string) {
    this.updateSection(id, (current) => ({ ...current, reviewStatus: 'in_review' as const }))
  }

  submitDecision(id: string, decision: string, comment: string) {
    this.updateSection(id, (current) => ({
      ...current,
      reviewStatus: 'decided' as const,
      reviewDecision: decision,
      comments: comment.trim()
        ? [...current.comments, { id: `c-${current.id}-${decision}`, author: 'You', body: comment.trim(), status: 'open' as const, at: new Date(0).toISOString() }]
        : current.comments,
    }))
  }

  approveOutline(id: string): GenerationJob | null {
    const job = this.currentJob(id)
    if (!job) return null
    const next: GenerationJob = {
      ...job,
      status: 'generating',
      outline: { state: 'approved', version: job.outline.version, sections: job.outline.sections },
    }
    this.commit({ ...this.snapshot, jobs: this.snapshot.jobs.map((item) => (item.id === id ? next : item)) })
    return next
  }

  signApproval(id: string): ApprovalRecord | null {
    const record = this.currentApproval(id)
    if (!record) return null
    const next: ApprovalRecord = { ...record, signed: true }
    this.commit({ ...this.snapshot, approvals: this.snapshot.approvals.map((item) => (item.id === id ? next : item)) })
    return next
  }
}

let session: FixtureDraftingRepository | undefined

/** One session per page load. Tests reset it between cases. */
export function draftingSession(): FixtureDraftingRepository {
  session ??= new FixtureDraftingRepository()
  return session
}

export function resetDraftingSession(): void {
  draftingSession().reset()
}
