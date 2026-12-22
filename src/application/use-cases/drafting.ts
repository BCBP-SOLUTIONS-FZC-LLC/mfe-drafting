import type { AiProvenance } from '../../domain/entities/generation'
import type { DraftingRepository, LoadOptions } from '../../domain/repositories'
import type { RichNode } from '../../domain/entities/richText'

export class ListSectionsUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(o: LoadOptions) {
    return this.drafting.listSections(o)
  }
  current() {
    return this.drafting.currentSections()
  }
}

export class GetSectionUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string, o: LoadOptions) {
    return this.drafting.getSection(id, o)
  }
  current(id: string) {
    return this.drafting.currentSection(id)
  }
}

export class ListJobsUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(o: LoadOptions) {
    return this.drafting.listJobs(o)
  }
  current() {
    return this.drafting.currentJobs()
  }
}

export class GetJobUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string, o: LoadOptions) {
    return this.drafting.getJob(id, o)
  }
  current(id: string) {
    return this.drafting.currentJob(id)
  }
}

export class GetApprovalUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string, o: LoadOptions) {
    return this.drafting.getApproval(id, o)
  }
  current(id: string) {
    return this.drafting.currentApproval(id)
  }
}

export class GetDraftingInfoUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(o: LoadOptions) {
    return this.drafting.getInfo(o)
  }
  current() {
    return this.drafting.currentInfo()
  }
}

export class SaveSectionUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string) {
    return this.drafting.saveSection(id)
  }
}

export class ChangeSectionUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  discard(id: string) {
    this.drafting.discardSection(id)
  }
  merge(id: string) {
    this.drafting.mergeSection(id)
  }
  viewVersion(id: string, version: number) {
    this.drafting.setViewingVersion(id, version)
  }
  editBody(id: string, content: RichNode) {
    this.drafting.editBody(id, content)
  }
  markPassage(id: string, provenance: AiProvenance) {
    this.drafting.markPassage(id, { ...provenance, passage: true })
  }
  insertParagraph(id: string, text: string, provenance?: AiProvenance) {
    this.drafting.insertParagraph(id, text, provenance)
  }
  replaceBody(id: string, text: string, provenance?: AiProvenance) {
    this.drafting.replaceBody(id, text, provenance)
  }
  removeClaim(id: string, claimId: string) {
    this.drafting.removeClaim(id, claimId)
  }
  acceptClaim(id: string, claimId: string) {
    this.drafting.acceptClaim(id, claimId)
  }
  ignoreGap(id: string, gapId: string) {
    this.drafting.ignoreGap(id, gapId)
  }
  requestGap(id: string, gapId: string) {
    this.drafting.requestGap(id, gapId)
  }
  addComment(id: string, author: string, body: string) {
    this.drafting.addComment(id, author, body)
  }
  resolveComment(id: string, commentId: string) {
    this.drafting.resolveComment(id, commentId)
  }
  submitForReview(id: string) {
    this.drafting.submitForReview(id)
  }
  submitDecision(id: string, decision: string, comment: string) {
    this.drafting.submitDecision(id, decision, comment)
  }
}

export class ApproveOutlineUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string) {
    return this.drafting.approveOutline(id)
  }
}

export class SignApprovalUseCase {
  private readonly drafting: DraftingRepository
  constructor(drafting: DraftingRepository) {
    this.drafting = drafting
  }
  execute(id: string) {
    return this.drafting.signApproval(id)
  }
}
