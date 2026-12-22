import type { DraftingInfo, SectionSummary, SectionWorkspace } from '../entities/drafting'

/** A save of a version older than the latest one is a conflict, not a write. */
export function versionConflict(section: SectionWorkspace): boolean {
  return section.viewingVersion < section.latestVersion
}

/** Blank lines separate paragraphs. Text with nothing but space stays as one paragraph. */
export function splitParagraphs(text: string): string[] {
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  return paragraphs.length ? paragraphs : [text]
}

/** Move the editor onto the latest version (discard or merge). */
export function alignToLatest(section: SectionWorkspace): SectionWorkspace {
  return { ...section, version: section.latestVersion, viewingVersion: section.latestVersion }
}

export function toSectionSummary(section: SectionWorkspace): SectionSummary {
  return {
    id: section.id,
    name: section.sectionName,
    deliverable: section.deliverableName,
    mode: section.reviewStatus === 'in_review' ? 'review' : 'draft',
  }
}

export function openCommentFeed(sections: readonly SectionWorkspace[]): DraftingInfo {
  const items = sections.flatMap((section) =>
    section.comments
      .filter((comment) => comment.status === 'open')
      .map((comment) => ({
        id: comment.id,
        sectionId: section.id,
        sectionName: section.sectionName,
        author: comment.author,
        body: comment.body,
      })),
  )
  return { unreadNotifications: items.length, items }
}
