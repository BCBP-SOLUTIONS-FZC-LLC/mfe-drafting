import type {
  ArtefactInfo,
  ArtefactSection,
  Page,
  SectionContent,
  VersionDetail,
  VersionSummary,
} from '../../domain/entities/artefact'

export type ReadOptions = { signal: AbortSignal }
export type PageOptions = ReadOptions & { limit?: number; offset?: number }

/**
 * R&G's artefact reads (A-1 to A-4, A-9). Each rejects with a ProblemError: 404 ARTEFACT_NOT_FOUND ("this AI
 * content isn't available to you"), 503 ARTEFACT_CONTENT_UNAVAILABLE (A-9), and the usual 403s.
 */
export interface Artefacts {
  /** A-1. */
  get(artefactId: string, o: ReadOptions): Promise<ArtefactInfo>
  /** A-2, newest version first. */
  listVersions(artefactId: string, o: PageOptions): Promise<Page<VersionSummary>>
  /** A-3. */
  getVersion(artefactId: string, versionNo: number, o: ReadOptions): Promise<VersionDetail>
  /** A-4. */
  listSections(artefactId: string, o: PageOptions): Promise<Page<ArtefactSection>>
  /** A-9, with its evidence tier and retrieval set. `versionNo` is the SECTION version number. */
  readSection(artefactId: string, ref: string, versionNo: number, o: ReadOptions): Promise<SectionContent>
}
