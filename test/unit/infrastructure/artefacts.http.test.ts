import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { mockApi, mockProblem } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { describe, expect, it } from 'vitest'
import { httpArtefacts, toArtefactInfo, toSectionContent, toTier, toVersionDetail, toVersionSummary } from '../../../src/infrastructure/api/artefacts.http'
import { startPlatform } from '../../fixtures/platform'

const summary = (over: object = {}) => ({
  id: 'av-2', version_no: 2, origin: 'regeneration', created_at: '2026-12-12T10:00:00Z', evidence_tier: 'PARTIAL', completeness: 'partial', delivery: 'delivered',
  eligibility: { state: 'GENERATABLE', requested_mode: 'automation', effective_mode: 'assistance', clamped: true, clamp_reason: 'profile_withholds_unattended_completion', profile_version: 'dp-1' },
  superseded_by_section_edit: true, minted_reason: 'regenerate', ...over,
})
const detail = (over: object = {}) => ({
  ...summary(),
  instruction: 'More detail', model_profile_id: 'mp', prompt_hash: 'h', domain_profile_version: 'dp', language_pack_version: 'lp', review_context_read: true, disclaimer_ref: 'disc-1',
  degradation_markers: [{ stage: 'embed', reason: 'quota_refused', applied_fallback: 'lexical_only' }, 'junk'],
  sections: [
    {
      section_version_id: 'sv-2', section_ref: 'sec-1', retrieval_set_id: 'rs-1', evidence_tier: 'SUPPORTED', completeness: 'complete',
      completeness_detail: { items_total: 4, items_addressed: 3, missed_items: ['A', 7] },
      groundedness: {
        supported: 3, unsupported: 1, miscited: 0, gaps: 0, tiers_run: [1, 'judge', null],
        claims: [{ claim_ordinal: 1, outcome: 'supported', cited_chunk_ids: ['ch-1'] }, { bogus: true }],
        cited_document_versions: [{ document_id: 'd1', document_version: 2 }, { document_id: 'x' }],
      },
      citation_map: { 'c-01': 'ch-1', 'c-02': 7 },
    },
  ],
  ...over,
})

describe('A-1 to A-4 and A-9 mappers', () => {
  it('maps a version summary, unknown tiers and origins fall back, never to a grade', () => {
    expect(toVersionSummary(summary())).toMatchObject({
      id: 'av-2', versionNo: 2, origin: 'regeneration', evidenceTier: 'PARTIAL', completeness: 'partial', supersededBySectionEdit: true,
      eligibility: { clamped: true, requestedMode: 'automation', effectiveMode: 'assistance', clampReason: 'profile_withholds_unattended_completion', profileVersion: 'dp-1' },
    })
    expect(toVersionSummary(summary({ evidence_tier: 'A+', completeness: 'x', origin: 'x', eligibility: null }))).toMatchObject({
      evidenceTier: 'NOT_COMPUTED', completeness: 'not_computed', origin: 'original', eligibility: { clamped: false },
    })
    expect(toTier('SUPPORTED')).toBe('SUPPORTED')
    expect(toTier(undefined)).toBe('NOT_COMPUTED')
    expect(() => toVersionSummary({ id: 'x' })).toThrow(NetworkError)
    expect(() => toVersionSummary(null)).toThrow(NetworkError)
  })

  it('maps a version in full: sections, claims, citation map (raw keys), cited documents, markers', () => {
    const d = toVersionDetail(detail())
    expect(d).toMatchObject({ instruction: 'More detail', modelProfileId: 'mp', promptHash: 'h', reviewContextRead: true, disclaimerRef: 'disc-1' })
    expect(d.degradationMarkers).toEqual([{ stage: 'embed', reason: 'quota_refused', appliedFallback: 'lexical_only' }])
    const s = d.sections[0]
    expect(s.citationMap).toEqual({ 'c-01': 'ch-1' })
    expect(s.completenessDetail).toEqual({ itemsTotal: 4, itemsAddressed: 3, missedItems: ['A'] })
    expect(s.groundedness).toMatchObject({ supported: 3, unsupported: 1, tiersRun: [1, 'judge'], citedDocumentVersions: [{ documentId: 'd1', documentVersion: 2 }] })
    expect(s.groundedness?.claims).toHaveLength(1)
    expect(s.groundedness?.claims[0]).toMatchObject({ claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['ch-1'] })
  })

  it('tolerates a section with no evidence and a version with no sections', () => {
    const d = toVersionDetail(detail({ sections: [{ section_version_id: 'sv', evidence_tier: 'NOPE', completeness: 'complete' }], degradation_markers: undefined, instruction: undefined }))
    expect(d.sections[0]).toMatchObject({ evidenceTier: 'NOT_COMPUTED', groundedness: undefined, completenessDetail: undefined, citationMap: undefined })
    expect(toVersionDetail(summary()).sections).toEqual([])
    expect(() => toVersionDetail(detail({ sections: [{ evidence_tier: 'SUPPORTED' }] }))).toThrow(NetworkError)
  })

  it('maps an artefact with and without a current version', () => {
    const a = toArtefactInfo({ id: 'art-1', kind: 'section', capability: 'section_draft', status: 'active', archive_state: 'active', tender_id: 't1', tender_section_ref: 'r', created_by: 'u1', current_run_id: 'g1', record_version: 4, current_version: summary() })
    expect(a).toMatchObject({ id: 'art-1', tenderId: 't1', tenderSectionRef: 'r', createdBy: 'u1', currentRunId: 'g1', recordVersion: 4 })
    expect(a.currentVersion?.id).toBe('av-2')
    expect(toArtefactInfo({ id: 'x' })).toMatchObject({ kind: '', recordVersion: 0, currentVersion: undefined })
    expect(() => toArtefactInfo({})).toThrow(NetworkError)
  })

  it('maps A-9 text and rejects a body without it', () => {
    expect(toSectionContent({ content: 'Text [c-01]', content_type: 'text/markdown', evidence_tier: 'SUPPORTED', origin: 'regeneration', retrieval_set_id: 'rs-1', section_version_id: 'sv', version_no: 3 })).toEqual({
      content: 'Text [c-01]', contentType: 'text/markdown', evidenceTier: 'SUPPORTED', origin: 'regeneration', retrievalSetId: 'rs-1', sectionVersionId: 'sv', versionNo: 3,
    })
    expect(toSectionContent({ content: '', version_no: 1 })).toMatchObject({ contentType: 'text/plain', evidenceTier: 'NOT_COMPUTED', origin: undefined })
    expect(() => toSectionContent({ version_no: 1 })).toThrow(NetworkError)
  })
})

describe('artefact reads over the SDK client', () => {
  const o = () => ({ signal: new AbortController().signal })
  const path = (r: Request) => {
    const u = new URL(r.url)
    return `${u.pathname}${u.search}`
  }

  it('calls each route with its path parameters and paging', async () => {
    startPlatform()
    const seen: string[] = []
    const reply = (body: unknown) => (r: Request) => {
      seen.push(path(r))
      return Response.json(body)
    }
    mockApi({
      'GET /v1/artefacts/:id': reply({ id: 'art-1' }),
      'GET /v1/artefacts/:id/versions': reply({ items: [summary()], total: 5, limit: 1, offset: 2 }),
      'GET /v1/artefacts/:id/versions/:version': reply(detail()),
      'GET /v1/artefacts/:id/sections': reply({
        items: [
          { section_id: 's1', section_ref: 'r', section_type: 'team', ordinal: 2, state: 'gap', is_foundation: true, evidence_tier: 'PARTIAL', section_version_no: 1, flagged_for_review: true, flagged_reason: 'fact', gap_reason: 'g', failure_reason: 'f' },
          { section_id: 's2', state: 'weird' },
        ],
      }),
      'GET /v1/artefacts/:id/sections/:ref/versions/:version/content': reply({ content: 'T', version_no: 2 }),
    })
    const api = httpArtefacts(createApiClient({ mfe: 'drafting' }))
    expect((await api.get('art-1', o())).id).toBe('art-1')
    expect(await api.listVersions('art-1', { ...o(), limit: 1, offset: 2 })).toMatchObject({ total: 5, limit: 1, offset: 2 })
    expect((await api.getVersion('art-1', 2, o())).versionNo).toBe(2)
    const sections = await api.listSections('art-1', { ...o(), limit: 50 })
    expect(sections.items[0]).toMatchObject({ sectionId: 's1', state: 'gap', isFoundation: true, flaggedForReview: true, flaggedReason: 'fact', gapReason: 'g', failureReason: 'f', evidenceTier: 'PARTIAL', sectionVersionNo: 1 })
    expect(sections.items[1]).toMatchObject({ state: 'pending', flaggedForReview: false, sectionType: '', ordinal: 0 })
    expect((await api.readSection('art-1', 'sec-1', 2, o())).content).toBe('T')
    expect(seen).toEqual([
      '/api/v1/artefacts/art-1',
      '/api/v1/artefacts/art-1/versions?limit=1&offset=2',
      '/api/v1/artefacts/art-1/versions/2',
      '/api/v1/artefacts/art-1/sections?limit=50',
      '/api/v1/artefacts/art-1/sections/sec-1/versions/2/content',
    ])
  })

  it('defaults page fields, rejects a body that is not a page, and passes problems through', async () => {
    startPlatform()
    mockApi({
      'GET /v1/artefacts/:id/versions': () => Response.json({ items: [] }),
      'GET /v1/artefacts/:id/sections': () => Response.json({ nope: true }),
      'GET /v1/artefacts/:id': () => mockProblem({ status: 404, title: 'Gone', errorCode: 'ARTEFACT_NOT_FOUND' } as never),
    })
    const api = httpArtefacts(createApiClient({ mfe: 'drafting' }))
    expect(await api.listVersions('a', o())).toEqual({ items: [], total: 0, limit: 0, offset: 0 })
    await expect(api.listSections('a', o())).rejects.toBeInstanceOf(NetworkError)
    await expect(api.get('a', o())).rejects.toBeInstanceOf(ProblemError)
  })
})
