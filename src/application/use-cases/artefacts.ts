import type {
  ArtefactInfo,
  ArtefactSection,
  Page,
  SectionContent,
  VersionDetail,
  VersionSummary,
} from '../../domain/entities/artefact'
import type { Artefacts } from '../ports/artefacts'

type Read = { signal: AbortSignal }

/**
 * The artefact reads with the caching rules of LLM spec §9: A-9 text is immutable, so it is kept for the session
 * by (artefact, ref, section version number); so is an A-3 version, which does not change once minted. A-1, A-2
 * and A-4 move with every regeneration and are always read again. Failed reads are never kept.
 * A kept read is not tied to the first caller's signal (that caller leaving must not cancel it for the next);
 * callers ignore a result they no longer need.
 */
export class ArtefactReader {
  private readonly text = new Map<string, Promise<SectionContent>>()
  private readonly versions = new Map<string, Promise<VersionDetail>>()
  private readonly port: Artefacts

  constructor(port: Artefacts) {
    this.port = port
  }

  get(id: string, o: Read): Promise<ArtefactInfo> {
    return this.port.get(id, o)
  }
  listVersions(id: string, o: Read & { limit?: number; offset?: number }): Promise<Page<VersionSummary>> {
    return this.port.listVersions(id, o)
  }
  listSections(id: string, o: Read & { limit?: number; offset?: number }): Promise<Page<ArtefactSection>> {
    return this.port.listSections(id, o)
  }
  /** A-3. Cached by (artefact, version number). */
  getVersion(id: string, versionNo: number): Promise<VersionDetail> {
    return this.keep(this.versions, `${id}|${versionNo}`, () => this.port.getVersion(id, versionNo, { signal: new AbortController().signal }))
  }
  /** A-9. Cached forever by (artefact, ref, SECTION version number): never pass the artefact's `versionNo`. */
  readSection(id: string, ref: string, sectionVersionNo: number): Promise<SectionContent> {
    return this.keep(this.text, `${id}|${ref}|${sectionVersionNo}`, () =>
      this.port.readSection(id, ref, sectionVersionNo, { signal: new AbortController().signal }),
    )
  }

  private keep<T>(map: Map<string, Promise<T>>, key: string, read: () => Promise<T>): Promise<T> {
    const hit = map.get(key)
    if (hit) return hit
    const pending = read()
    map.set(key, pending)
    pending.catch(() => {
      if (map.get(key) === pending) map.delete(key)
    })
    return pending
  }
}
