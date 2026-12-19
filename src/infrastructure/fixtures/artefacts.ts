// A-1 to A-4 and A-9 for the fixture adapter. Ids match the fixture streams (`art-1`, chunks `ch-1`..) and R-5's sets.
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { Artefacts } from '../../application/ports/artefacts'
import type { ArtefactInfo, ArtefactSection, Page, SectionContent, VersionDetail, VersionSummary } from '../../domain/entities/artefact'

const notFound = () =>
  new ProblemError({ type: 'https://errors.example/artefact_not_found', title: 'Not found', status: 404, errorCode: 'ARTEFACT_NOT_FOUND', extensions: {} })

const eligibility = { state: 'GENERATABLE', requestedMode: 'assistance', effectiveMode: 'assistance', clamped: false, profileVersion: 'dp-1' }

const v = (n: number, over: Partial<VersionSummary> = {}): VersionSummary => ({
  id: `av-${n}`,
  versionNo: n,
  origin: n === 1 ? 'original' : 'regeneration',
  createdAt: `2026-12-1${n}T10:00:00Z`,
  evidenceTier: n === 1 ? 'PARTIAL' : 'SUPPORTED',
  completeness: n === 1 ? 'partial' : 'complete',
  eligibility,
  supersededBySectionEdit: false,
  ...over,
})

const VERSIONS: readonly VersionSummary[] = [v(3, { origin: 'coherence_repair', supersededBySectionEdit: true }), v(2), v(1)]

export const FIXTURE_ARTEFACT: ArtefactInfo = {
  id: 'art-1',
  kind: 'section',
  capability: 'section_draft',
  status: 'active',
  archiveState: 'active',
  tenderId: 'tender-1',
  tenderSectionRef: 'sec-method',
  createdBy: 'user-1',
  createdAt: '2026-12-11T10:00:00Z',
  updatedAt: '2026-12-13T10:00:00Z',
  currentRunId: 'gen-1',
  currentVersion: VERSIONS[0],
  recordVersion: 3,
}

const detail = (s: VersionSummary): VersionDetail => ({
  ...s,
  instruction: s.versionNo === 2 ? 'Make the transition plan more specific' : undefined,
  degradationMarkers: [],
  delivery: 'delivered',
  modelProfileId: 'mp-1',
  promptHash: 'sha256:abc',
  domainProfileVersion: 'dp-1',
  languagePackVersion: 'lp-1',
  reviewContextRead: false,
  sections: [
    {
      sectionVersionId: `sv-${s.versionNo}`,
      sectionRef: 'sec-method',
      retrievalSetId: 'rs-1',
      evidenceTier: s.evidenceTier,
      completeness: s.completeness,
      completenessDetail: { itemsTotal: 4, itemsAddressed: s.versionNo === 1 ? 3 : 4, missedItems: s.versionNo === 1 ? ['Describe the transition plan'] : [] },
      groundedness: {
        supported: s.versionNo === 1 ? 17 : 18,
        unsupported: s.versionNo === 1 ? 1 : 0,
        miscited: s.versionNo === 1 ? 1 : 0,
        gaps: 0,
        tiersRun: ['deterministic', 'judge'],
        claims: [
          { claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['ch-1'] },
          { claimOrdinal: 2, outcome: s.versionNo === 1 ? 'miscited' : 'supported', citedChunkIds: ['ch-2'], correctedChunkIds: s.versionNo === 1 ? ['ch-7'] : undefined },
        ],
        citedDocumentVersions: [{ documentId: 'doc-1', documentVersion: 2 }],
      },
      citationMap: { 'c-01': 'ch-1', 'c-02': 'ch-2' },
    },
  ],
})

const SECTIONS: readonly ArtefactSection[] = [
  { sectionId: 'sec-id-1', sectionRef: 'sec-method', sectionType: 'method_statement', ordinal: 1, state: 'complete', isFoundation: true, evidenceTier: 'SUPPORTED', sectionVersionId: 'sv-2', sectionVersionNo: 2, flaggedForReview: false },
  { sectionId: 'sec-id-2', sectionRef: 'sec-team', sectionType: 'team', ordinal: 2, state: 'gap', isFoundation: false, flaggedForReview: false, gapReason: 'insufficient_sources' },
]

const TEXTS: Record<number, string> = {
  1: 'The proposed approach follows a phased delivery model [c-01]. Reporting is monthly [c-02].',
  2: 'The proposed approach follows a phased delivery model covering discovery, build and transition [c-01]. Reporting is monthly [c-02].',
}

const page = <T,>(items: readonly T[], o: { limit?: number; offset?: number }): Page<T> => {
  const offset = o.offset ?? 0
  const limit = o.limit ?? items.length
  return { items: items.slice(offset, offset + limit), total: items.length, limit, offset }
}

export function fixtureArtefacts(): Artefacts {
  const known = (id: string) => (id === FIXTURE_ARTEFACT.id ? Promise.resolve() : Promise.reject(notFound()))
  return {
    get: (id) => known(id).then(() => FIXTURE_ARTEFACT),
    listVersions: (id, o) => known(id).then(() => page(VERSIONS, o)),
    getVersion: (id, n) =>
      known(id).then(() => {
        const s = VERSIONS.find((x) => x.versionNo === n)
        if (!s) throw notFound()
        return detail(s)
      }),
    listSections: (id, o) => known(id).then(() => page(SECTIONS, o)),
    readSection: (id, _ref, n) =>
      known(id).then((): SectionContent => {
        const content = TEXTS[n]
        if (!content) throw notFound()
        return { content, contentType: 'text/plain', evidenceTier: n === 1 ? 'PARTIAL' : 'SUPPORTED', origin: n === 1 ? 'original' : 'regeneration', retrievalSetId: 'rs-1', sectionVersionId: `sv-${n}`, versionNo: n }
      }),
  }
}
