import { isProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ArtefactSection, SectionContent } from '../../domain/entities/artefact'
import type { ArtefactReader } from './artefacts'

export type LocatedText = {
  /** The SECTION version number (A-9's `{no}`), never the artefact's. */
  sectionVersionNo: number
  current: SectionContent
  /** The section version before it, when there is one. */
  prior?: SectionContent
}

/**
 * A-3 names a section version by id only, and A-9 is addressed by its number. Walks down from the section's
 * newest number (A-4) until the stored text carries that section version id, then reads the one before for the
 * diff. Reads are cached by the reader, so a second look at a version costs nothing. Resolves undefined when no
 * stored version carries the id. Rejects with the problem of a failed read (404 and 503 included); only the
 * prior read is allowed to be missing.
 */
export async function locateSectionText(
  reader: ArtefactReader,
  artefactId: string,
  ref: string,
  newestNo: number,
  sectionVersionId: string | undefined,
): Promise<LocatedText | undefined> {
  for (let no = newestNo; no >= 1; no--) {
    const current = await reader.readSection(artefactId, ref, no)
    if (sectionVersionId !== undefined && current.sectionVersionId !== sectionVersionId) continue
    let prior: SectionContent | undefined
    if (no > 1) {
      try {
        prior = await reader.readSection(artefactId, ref, no - 1)
      } catch (err) {
        if (!(isProblemError(err) && err.status === 404)) throw err
      }
    }
    return { sectionVersionNo: no, current, prior }
  }
  return undefined
}

const SECTION_PAGE = 100

/** Every A-4 item of an artefact (it pages; the roll-up and the ref lookup need all of them). */
export async function listAllSections(reader: ArtefactReader, artefactId: string, signal: AbortSignal): Promise<ArtefactSection[]> {
  const all: ArtefactSection[] = []
  for (;;) {
    const page = await reader.listSections(artefactId, { signal, limit: SECTION_PAGE, offset: all.length })
    all.push(...page.items)
    if (page.items.length === 0 || all.length >= page.total) return all
  }
}

/**
 * The section of an artefact a route's ref names: A-9's `{ref}` is the Tender section ref for a drafted Section
 * and the W-2 `section_id` for a long-form one. A single-section artefact is that section whatever it is called.
 */
export function findSection(sections: readonly ArtefactSection[], ref: string): ArtefactSection | undefined {
  return sections.find((s) => s.sectionRef === ref || s.sectionId === ref) ?? (sections.length === 1 ? sections[0] : undefined)
}

/** What A-9 takes as `{ref}` for a section. */
export const storedRef = (s: ArtefactSection): string => s.sectionRef ?? s.sectionId
