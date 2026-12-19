import { useEffect, useState } from 'react'
import type { ArtefactInfo, ArtefactSection, VersionDetail } from '../../domain/entities/artefact'
import { useDependencies } from '../dependencies'

export type RunArtefact = {
  /** A-1: the current document version (`currentVersion.id` is A-5's `base_version_id`) and its eligibility. */
  info?: ArtefactInfo
  /** A-4, by section ref. W-2's rows lack the foundation flag and the section type; these carry them. */
  sections: ReadonlyMap<string, ArtefactSection>
  /** A-3 of the current version, for the Domain Profile and Language Pack versions. */
  version?: VersionDetail
}

/**
 * What the stored artefact adds to a run (A-1, A-4, A-3). All of it is optional: a failed read leaves the screen
 * working on W-2 alone (no foundation marker, no regenerate), so none of these errors reaches the page. Read again
 * when `revision` moves (an event, or the page coming back to the foreground).
 */
export function useRunArtefact(artefactId: string | undefined, revision: number): RunArtefact {
  const { stored, telemetry } = useDependencies()
  const [data, setData] = useState<{ id: string; art: RunArtefact } | undefined>()

  useEffect(() => {
    if (!artefactId) return
    // A failed read leaves the screen on W-2 alone, but it is logged: nothing else tells anyone the artefact is unreadable.
    const degraded = (read: string) => (error: unknown) => {
      if (!controller.signal.aborted) telemetry.log('warn', 'drafting run: stored artefact read failed', { read, error })
      return undefined
    }
    const controller = new AbortController()
    const o = { signal: controller.signal }
    void (async () => {
      const [info, sections] = await Promise.all([
        stored.get(artefactId, o).catch(degraded('artefact')),
        stored.listSections(artefactId, { ...o, limit: 200 }).catch(degraded('sections')),
      ])
      const version = info?.currentVersion ? await stored.getVersion(artefactId, info.currentVersion.versionNo).catch(degraded('version')) : undefined
      if (controller.signal.aborted) return
      const byRef = new Map<string, ArtefactSection>()
      for (const s of sections?.items ?? []) if (s.sectionRef) byRef.set(s.sectionRef, s)
      // A failed read keeps what an earlier one found.
      setData((prev) => {
        const kept = prev?.id === artefactId ? prev.art : undefined
        return { id: artefactId, art: { info: info ?? kept?.info, sections: sections ? byRef : (kept?.sections ?? byRef), version: version ?? kept?.version } }
      })
    })()
    return () => controller.abort()
  }, [stored, telemetry, artefactId, revision])

  return data && data.id === artefactId ? data.art : { sections: new Map() }
}
