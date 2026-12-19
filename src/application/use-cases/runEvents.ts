import type { RunEvent } from '../../domain/entities/run'

/**
 * Which gateway events of one run reach the screen. Every event only invalidates W-2, so this decides when a
 * read is worth making:
 * - events of another run are dropped. Some events carry no generation id (`SectionCompleted`, `OutlineReady`),
 *   so those match on the artefact;
 * - a `GenerationProgressed` whose `progress_seq` is not above the last applied one is dropped (EVT-13: the
 *   gateway can redeliver and reorder);
 * - `ArtefactRegenerated` and `GenerationCompleted` for the same `artefact_version_id` are one event.
 */
export class RunEventGate {
  private readonly target: { generationId: string; artefactId: string }
  private lastSeq = -Infinity
  private readonly versions = new Set<string>()

  constructor(target: { generationId: string; artefactId: string }) {
    this.target = target
  }

  accept(e: RunEvent): boolean {
    const mine = e.generationId !== undefined ? e.generationId === this.target.generationId : e.artefactId === this.target.artefactId
    if (!mine) return false
    if (e.type === 'GenerationProgressed' && e.progressSeq !== undefined) {
      if (e.progressSeq <= this.lastSeq) return false
      this.lastSeq = e.progressSeq
    }
    if ((e.type === 'ArtefactRegenerated' || e.type === 'GenerationCompleted') && e.artefactVersionId !== undefined) {
      if (this.versions.has(e.artefactVersionId)) return false
      this.versions.add(e.artefactVersionId)
    }
    return true
  }
}
