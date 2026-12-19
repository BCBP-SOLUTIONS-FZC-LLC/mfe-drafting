// The stored side of AI output: artefacts, their versions and section versions, as R&G's read routes return them
// (A-1 to A-4, A-9; LLM spec §2.6). The wire's snake_case is mapped in the adapter, never in a component.
import type { DegradationMarker, EvidenceTier, VerdictCitation } from './generation'

/** Where a version came from. `coherence_repair` is the consistency pass of a long-form run. */
export type VersionOrigin = 'original' | 'regeneration' | 'coherence_repair'

export type CompletenessVerdict = 'complete' | 'partial' | 'insufficient' | 'not_computed'

export type VersionEligibility = {
  state?: string
  requestedMode?: string
  effectiveMode?: string
  clamped: boolean
  clampReason?: string
  profileVersion?: string
}

/** A-1. The artefact behind a Section or a document. */
export type ArtefactInfo = {
  id: string
  kind: string
  /** The capability that made it (`section_draft`, `document_generation`, ...). */
  capability: string
  status: string
  archiveState: string
  tenderId?: string
  tenderSectionRef?: string
  createdBy: string
  createdAt?: string
  updatedAt?: string
  currentRunId?: string
  /** The newest version, if any. */
  currentVersion?: VersionSummary
  /** The optimistic-lock value for the artefact record. */
  recordVersion: number
}

/** A-2 item. `id` is the artefact version id: what A-6 and A-5 take as `base_version_id`. */
export type VersionSummary = {
  id: string
  versionNo: number
  origin: VersionOrigin
  createdAt?: string
  evidenceTier: EvidenceTier
  completeness: CompletenessVerdict
  eligibility: VersionEligibility
  /** True when a section was regenerated after this version: the stored text may have moved on. */
  supersededBySectionEdit: boolean
  mintedReason?: string
}

export type Page<T> = { items: readonly T[]; total: number; limit: number; offset: number }

export type DocumentVersionRef = { documentId: string; documentVersion: number }

/** A-3: per-section evidence for one artefact version. `citationMap` is absent for older versions. */
export type VersionSection = {
  sectionVersionId: string
  sectionRef?: string
  retrievalSetId?: string
  evidenceTier: EvidenceTier
  completeness: CompletenessVerdict
  completenessDetail?: { itemsTotal: number; itemsAddressed: number; missedItems: readonly string[] }
  groundedness?: {
    supported: number
    unsupported: number
    miscited: number
    gaps: number
    tiersRun: readonly (string | number)[]
    claims: readonly VerdictCitation[]
    citedDocumentVersions: readonly DocumentVersionRef[]
  }
  citationMap?: Readonly<Record<string, string>>
}

/** A-3. One artefact version in full. */
export type VersionDetail = VersionSummary & {
  sections: readonly VersionSection[]
  degradationMarkers: readonly DegradationMarker[]
  delivery?: string
  disclaimerRef?: string
  /** The instruction the user gave for a regeneration, shown back to them (LLM-UX-12). */
  instruction?: string
  modelProfileId?: string
  promptHash?: string
  domainProfileVersion?: string
  languagePackVersion?: string
  reviewContextRead?: boolean
}

/** A-4 item: one section of an artefact. Its `sectionId` is what A-9 and W-2 call `section_id`. */
export type ArtefactSection = {
  sectionId: string
  sectionRef?: string
  sectionType: string
  ordinal: number
  /** Generation state of the section: a vocabulary of its own, never merged with Tender's review state. */
  state: 'pending' | 'generating' | 'complete' | 'gap' | 'failed'
  isFoundation: boolean
  evidenceTier?: EvidenceTier
  sectionVersionId?: string
  /** A-9's `{no}`. */
  sectionVersionNo?: number
  flaggedForReview: boolean
  flaggedReason?: string
  gapReason?: string
  failureReason?: string
}

/** A-9. Stored, immutable text of one section version; `[c-NN]` markers resolve against A-3's citation map. */
export type SectionContent = {
  content: string
  contentType: string
  evidenceTier: EvidenceTier
  origin?: VersionOrigin
  retrievalSetId?: string
  sectionVersionId?: string
  versionNo: number
}
