import type { ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { Artefacts } from '../../application/ports/artefacts'
import type {
  ArtefactInfo,
  ArtefactSection,
  CompletenessVerdict,
  Page,
  SectionContent,
  VersionDetail,
  VersionEligibility,
  VersionOrigin,
  VersionSection,
  VersionSummary,
} from '../../domain/entities/artefact'
import type { EvidenceTier, VerdictCitation } from '../../domain/entities/generation'
import { camelize } from './generationStream.http'

const obj = (v: unknown): Record<string, unknown> | undefined =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const malformed = (what: string) => new NetworkError(false, `malformed-${what}`)

const TIERS: readonly EvidenceTier[] = ['SUPPORTED', 'PARTIAL', 'INSUFFICIENT', 'NOT_COMPUTED']
/** Any value that is not one of the four tiers is "Not graded" (LLM-UX-2): never promoted to a grade. */
export const toTier = (v: unknown): EvidenceTier => TIERS.find((t) => t === v) ?? 'NOT_COMPUTED'

const COMPLETENESS: readonly CompletenessVerdict[] = ['complete', 'partial', 'insufficient', 'not_computed']
const toCompleteness = (v: unknown): CompletenessVerdict => COMPLETENESS.find((c) => c === v) ?? 'not_computed'

const ORIGINS: readonly VersionOrigin[] = ['original', 'regeneration', 'coherence_repair']
const toOrigin = (v: unknown): VersionOrigin => ORIGINS.find((o) => o === v) ?? 'original'

const SECTION_STATES = ['pending', 'generating', 'complete', 'gap', 'failed'] as const

function toEligibility(raw: unknown): VersionEligibility {
  const e = obj(raw) ?? {}
  return {
    state: str(e.state),
    requestedMode: str(e.requested_mode),
    effectiveMode: str(e.effective_mode),
    clamped: e.clamped === true,
    clampReason: str(e.clamp_reason),
    profileVersion: str(e.profile_version),
  }
}

export function toVersionSummary(raw: unknown): VersionSummary {
  const v = obj(raw)
  const id = str(v?.id)
  const versionNo = num(v?.version_no)
  if (!v || !id || versionNo === undefined) throw malformed('version')
  return {
    id,
    versionNo,
    origin: toOrigin(v.origin),
    createdAt: str(v.created_at),
    evidenceTier: toTier(v.evidence_tier),
    completeness: toCompleteness(v.completeness),
    eligibility: toEligibility(v.eligibility),
    supersededBySectionEdit: v.superseded_by_section_edit === true,
    mintedReason: str(v.minted_reason),
  }
}

export function toArtefactInfo(raw: unknown): ArtefactInfo {
  const a = obj(raw)
  const id = str(a?.id)
  if (!a || !id) throw malformed('artefact')
  return {
    id,
    kind: str(a.kind) ?? '',
    capability: str(a.capability) ?? '',
    status: str(a.status) ?? '',
    archiveState: str(a.archive_state) ?? '',
    tenderId: str(a.tender_id),
    tenderSectionRef: str(a.tender_section_ref),
    createdBy: str(a.created_by) ?? '',
    createdAt: str(a.created_at),
    updatedAt: str(a.updated_at),
    currentRunId: str(a.current_run_id),
    currentVersion: a.current_version ? toVersionSummary(a.current_version) : undefined,
    recordVersion: num(a.record_version) ?? 0,
  }
}

const toClaim = (raw: unknown): VerdictCitation[] => {
  const c = camelize(raw) as Partial<VerdictCitation> | undefined
  return c && typeof c.claimOrdinal === 'number' && c.outcome
    ? [{ ...c, claimOrdinal: c.claimOrdinal, outcome: c.outcome, citedChunkIds: c.citedChunkIds ?? [] }]
    : []
}

/** `citation_map` keys are marker ids (`c-07`): read raw, never camelized. Non-string values are dropped. */
function toCitationMap(raw: unknown): Readonly<Record<string, string>> | undefined {
  const m = obj(raw)
  if (!m) return undefined
  return Object.fromEntries(Object.entries(m).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

function toVersionSection(raw: unknown): VersionSection {
  const s = obj(raw)
  const sectionVersionId = str(s?.section_version_id)
  if (!s || !sectionVersionId) throw malformed('version-section')
  const g = obj(s.groundedness)
  const d = obj(s.completeness_detail)
  return {
    sectionVersionId,
    sectionRef: str(s.section_ref),
    retrievalSetId: str(s.retrieval_set_id),
    evidenceTier: toTier(s.evidence_tier),
    completeness: toCompleteness(s.completeness),
    completenessDetail: d
      ? {
          itemsTotal: num(d.items_total) ?? 0,
          itemsAddressed: num(d.items_addressed) ?? 0,
          missedItems: arr(d.missed_items).filter((x): x is string => typeof x === 'string'),
        }
      : undefined,
    groundedness: g
      ? {
          supported: num(g.supported) ?? 0,
          unsupported: num(g.unsupported) ?? 0,
          miscited: num(g.miscited) ?? 0,
          gaps: num(g.gaps) ?? 0,
          tiersRun: arr(g.tiers_run).filter((x): x is string | number => typeof x === 'string' || typeof x === 'number'),
          claims: arr(g.claims).flatMap(toClaim),
          citedDocumentVersions: arr(g.cited_document_versions).flatMap((r) => {
            const o = obj(r)
            const documentId = str(o?.document_id)
            const documentVersion = num(o?.document_version)
            return documentId && documentVersion !== undefined ? [{ documentId, documentVersion }] : []
          }),
        }
      : undefined,
    citationMap: toCitationMap(s.citation_map),
  }
}

export function toVersionDetail(raw: unknown): VersionDetail {
  const v = obj(raw)
  const summary = toVersionSummary(raw)
  return {
    ...summary,
    sections: arr(v?.sections).map(toVersionSection),
    degradationMarkers: arr(v?.degradation_markers).flatMap((m) => {
      const o = obj(m)
      return o ? [{ stage: str(o.stage) ?? '', reason: str(o.reason) ?? '', appliedFallback: str(o.applied_fallback) ?? '' }] : []
    }),
    delivery: str(v?.delivery),
    disclaimerRef: str(v?.disclaimer_ref),
    instruction: str(v?.instruction),
    modelProfileId: str(v?.model_profile_id),
    promptHash: str(v?.prompt_hash),
    domainProfileVersion: str(v?.domain_profile_version),
    languagePackVersion: str(v?.language_pack_version),
    reviewContextRead: typeof v?.review_context_read === 'boolean' ? v.review_context_read : undefined,
  }
}

function toArtefactSection(raw: unknown): ArtefactSection {
  const s = obj(raw)
  const sectionId = str(s?.section_id)
  if (!s || !sectionId) throw malformed('section')
  return {
    sectionId,
    sectionRef: str(s.section_ref),
    sectionType: str(s.section_type) ?? '',
    ordinal: num(s.ordinal) ?? 0,
    state: SECTION_STATES.find((x) => x === s.state) ?? 'pending',
    isFoundation: s.is_foundation === true,
    evidenceTier: s.evidence_tier ? toTier(s.evidence_tier) : undefined,
    sectionVersionId: str(s.section_version_id),
    sectionVersionNo: num(s.section_version_no),
    flaggedForReview: s.flagged_for_review === true,
    flaggedReason: str(s.flagged_reason),
    gapReason: str(s.gap_reason),
    failureReason: str(s.failure_reason),
  }
}

export function toSectionContent(raw: unknown): SectionContent {
  const c = obj(raw)
  const versionNo = num(c?.version_no)
  if (!c || typeof c.content !== 'string' || versionNo === undefined) throw malformed('section-content')
  return {
    content: c.content,
    contentType: str(c.content_type) ?? 'text/plain',
    evidenceTier: toTier(c.evidence_tier),
    origin: c.origin ? toOrigin(c.origin) : undefined,
    retrievalSetId: str(c.retrieval_set_id),
    sectionVersionId: str(c.section_version_id),
    versionNo,
  }
}

function toPage<T>(raw: unknown, map: (x: unknown) => T): Page<T> {
  const p = obj(raw)
  if (!p || !Array.isArray(p.items)) throw malformed('page')
  return { items: p.items.map(map), total: num(p.total) ?? p.items.length, limit: num(p.limit) ?? p.items.length, offset: num(p.offset) ?? 0 }
}

const paging = (o: { limit?: number; offset?: number }) => ({
  ...(o.limit !== undefined ? { limit: o.limit } : {}),
  ...(o.offset !== undefined ? { offset: o.offset } : {}),
})

/** A-1 to A-4 and A-9 over the SDK ApiClient. Scope is re-resolved by R&G on every read. */
export function httpArtefacts(api: ApiClient): Artefacts {
  return {
    async get(id, o) {
      return toArtefactInfo((await api.get<unknown>('/v1/artefacts/:id', { params: { id }, signal: o.signal })).data)
    },
    async listVersions(id, o) {
      const res = await api.get<unknown>('/v1/artefacts/:id/versions', { params: { id }, query: paging(o), signal: o.signal })
      return toPage(res.data, toVersionSummary)
    },
    async getVersion(id, versionNo, o) {
      const res = await api.get<unknown>('/v1/artefacts/:id/versions/:version', { params: { id, version: versionNo }, signal: o.signal })
      return toVersionDetail(res.data)
    },
    async listSections(id, o) {
      const res = await api.get<unknown>('/v1/artefacts/:id/sections', { params: { id }, query: paging(o), signal: o.signal })
      return toPage(res.data, toArtefactSection)
    },
    async readSection(id, ref, versionNo, o) {
      const res = await api.get<unknown>('/v1/artefacts/:id/sections/:ref/versions/:version/content', {
        params: { id, ref, version: versionNo },
        signal: o.signal,
      })
      return toSectionContent(res.data)
    },
  }
}
