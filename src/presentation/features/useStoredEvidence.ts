import { useEffect, useState } from 'react'
import type { CompletenessVerdict } from '../../domain/entities/artefact'
import type { AiProvenance, DegradationMarker, EvidenceTier, VerdictCitation, VerdictFrame } from '../../domain/entities/generation'
import { useDependencies } from '../dependencies'

/** What the workspace knows, from R&G's stored reads, about the artefact version the shown Tender version came from. */
export type StoredEvidence = {
  /** `none`: human-written text with no provenance, so "Not graded". */
  status: 'none' | 'loading' | 'ready' | 'failed'
  error?: unknown
  tier: EvidenceTier
  completeness?: CompletenessVerdict
  missedItems: readonly string[]
  claims: readonly VerdictCitation[]
  citationMap?: Readonly<Record<string, string>>
  retrievalSetId?: string
  versionNo?: number
  groundedness?: { supported: number; unsupported: number; miscited: number; gaps: number }
  markers: readonly DegradationMarker[]
  /** A-4 `flagged_for_review`: a fact this section uses was updated. */
  flagged: boolean
}

const EMPTY: StoredEvidence = { status: 'none', tier: 'NOT_COMPUTED', missedItems: [], claims: [], markers: [], flagged: false }

/** The fresh verdict of a generation the user just inserted, in the shape of a stored read (shown until A-3 answers). */
export function evidenceFromVerdict(v: VerdictFrame): StoredEvidence {
  return {
    status: 'ready',
    tier: v.evidenceTier,
    completeness: v.completeness.verdict,
    missedItems: v.completeness.missedItems,
    claims: v.citations,
    citationMap: v.citationMap,
    retrievalSetId: v.retrievalSetId,
    versionNo: v.versionNo,
    groundedness: v.groundedness,
    markers: v.degradationMarkers,
    flagged: false,
  }
}

type Result = { key: string; value: StoredEvidence }

/**
 * A-2 (find the version whose id is the provenance's artefact version id) then A-3 for its evidence, and A-4 for
 * `flagged_for_review`. `refresh` re-reads after a reload. A failed A-4 only loses the flag; a failed A-2 or A-3
 * leaves the tier "Not graded" with the error to show.
 */
export function useStoredEvidence(provenance: AiProvenance | undefined, sectionRef: string, refresh = 0): StoredEvidence {
  const { stored, telemetry } = useDependencies()
  const artefactId = provenance?.artefactId
  const versionId = provenance?.artefactVersionId
  const key = `${artefactId}|${versionId}|${sectionRef}|${refresh}`
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    if (!artefactId) return
    const ctrl = new AbortController()
    let live = true
    const done = (value: StoredEvidence) => {
      if (live) setResult({ key, value })
    }
    void (async () => {
      try {
        const versions = await stored.listVersions(artefactId, { signal: ctrl.signal, limit: 100 })
        const summary = versionId ? versions.items.find((v) => v.id === versionId) : versions.items[0]
        if (!summary) return done({ ...EMPTY, status: 'ready' })
        const [detail, sections] = await Promise.all([
          stored.getVersion(artefactId, summary.versionNo),
          stored.listSections(artefactId, { signal: ctrl.signal, limit: 200 }).catch((error: unknown) => {
            // Only the review flag is lost, but nothing else would say why.
            if (live) telemetry.log('warn', 'drafting evidence: section list read failed', { error })
            return undefined
          }),
        ])
        const one = detail.sections.find((s) => s.sectionRef === sectionRef) ?? (detail.sections.length === 1 ? detail.sections[0] : undefined)
        const g = one?.groundedness
        const flagged = sections?.items.find((s) => s.sectionRef === sectionRef)?.flaggedForReview ?? false
        done({
          status: 'ready',
          tier: one?.evidenceTier ?? summary.evidenceTier,
          completeness: one?.completeness ?? summary.completeness,
          missedItems: one?.completenessDetail?.missedItems ?? [],
          claims: g?.claims ?? [],
          citationMap: one?.citationMap,
          retrievalSetId: one?.retrievalSetId,
          versionNo: summary.versionNo,
          groundedness: g && { supported: g.supported, unsupported: g.unsupported, miscited: g.miscited, gaps: g.gaps },
          markers: detail.degradationMarkers,
          flagged,
        })
      } catch (error) {
        if (live) telemetry.log('warn', 'drafting evidence: stored version read failed', { error })
        done({ ...EMPTY, status: 'failed', error })
      }
    })()
    return () => {
      live = false
      ctrl.abort()
    }
  }, [stored, telemetry, artefactId, versionId, sectionRef, key])

  if (!artefactId) return EMPTY
  return result?.key === key ? result.value : { ...EMPTY, status: 'loading' }
}
