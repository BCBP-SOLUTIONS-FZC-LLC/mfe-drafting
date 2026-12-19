import type { VersionOrigin } from '../../domain/entities/artefact'

/**
 * What the workspace needs from the gateway's events (ArtefactRegenerated, SectionCompleted): which artefact and
 * Section a new version touched, and where it came from. The run slice builds the real gateway events; the
 * composition root wires a no-op until then, and the workspace's polling (A-1 on focus) works without it.
 */
export type SectionEvent = {
  kind: 'artefact_regenerated' | 'section_completed'
  artefactId: string
  /** The Tender section ref the event touches, when the event names one. */
  sectionRef?: string
  origin?: VersionOrigin
}

export interface SectionEvents {
  /** Calls `listener` for each event; returns the unsubscribe. */
  subscribe(listener: (event: SectionEvent) => void): () => void
}

/** The default: no events. */
export const noSectionEvents: SectionEvents = { subscribe: () => () => undefined }
