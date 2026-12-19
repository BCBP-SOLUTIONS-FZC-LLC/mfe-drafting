import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { mockApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { describe, expect, it } from 'vitest'
import { RUN_FAILURE_REASONS, RUN_STAGES, RUN_STATUSES } from '../../../src/domain/entities/drafting'
import { httpRuns, toHandle, toRun, toSignal } from '../../../src/infrastructure/api/runs.http'
import { startPlatform } from '../../fixtures/platform'
import { problemResponse } from '../../fixtures/problems'

const wire = (over: object = {}) => ({
  generation_id: 'g-1',
  artefact_id: 'a-1',
  status: 'generating',
  current_stage: 'stage2',
  failure_reason: null,
  failed_at_stage: null,
  progress: { total: 3, complete: 1, gap: 1, failed: 0 },
  outline: {
    state: 'approved',
    version: 2,
    ready_at: '2026-12-01T00:00:00Z',
    gate_expires_at: '2026-12-08T00:00:00Z',
    sections: [{ ref: 'r1', type: 'delivery_plan' }, { ref: 'bad' }],
  },
  sections: [
    { ref: 'r1', section_id: 's1', state: 'complete', evidence_tier: 'SUPPORTED', section_version_no: 2, section_version_id: 'sv-2', retrieval_set_id: 'rs-1', flagged_for_review: true },
    { ref: 'r2', section_id: 's2', state: 'gap', gap_reason: 'insufficient_twice', evidence_tier: null },
    { ref: 'r3', section_id: 's3', state: 'failed', failure_reason: 'inference_unavailable' },
  ],
  established_facts: { access_method: 'crane', camelCase_key: 'kept', n: 3 },
  coherence: { verdict: 'consistent', computed_at: '2026-12-02T00:00:00Z' },
  scope_narrowed: true,
  origin: 'regeneration',
  ...over,
})

describe('W-2 mapper', () => {
  it('maps every field, keeping established_facts keys exactly as they come', () => {
    const r = toRun(wire())
    expect(r).toMatchObject({
      generationId: 'g-1',
      artefactId: 'a-1',
      status: 'generating',
      currentStage: 'stage2',
      failureReason: undefined,
      progress: { total: 3, complete: 1, gap: 1, failed: 0 },
      outline: { state: 'approved', version: 2, readyAt: '2026-12-01T00:00:00Z', gateExpiresAt: '2026-12-08T00:00:00Z', sections: [{ ref: 'r1', type: 'delivery_plan' }] },
      coherence: { verdict: 'consistent', computedAt: '2026-12-02T00:00:00Z' },
      scopeNarrowed: true,
      origin: 'regeneration',
    })
    expect(r.establishedFacts).toEqual({ access_method: 'crane', camelCase_key: 'kept' })
    expect(r.sections[0]).toEqual({
      ref: 'r1', sectionId: 's1', state: 'complete', evidenceTier: 'SUPPORTED', gapReason: undefined, failureReason: undefined, flaggedForReview: true, sectionVersionNo: 2, sectionVersionId: 'sv-2', retrievalSetId: 'rs-1',
    })
    expect(r.sections[1]).toMatchObject({ state: 'gap', gapReason: 'insufficient_twice', evidenceTier: undefined, flaggedForReview: false })
    expect(r.sections[2]).toMatchObject({ state: 'failed', failureReason: 'inference_unavailable' })
  })

  it.each(RUN_STATUSES)('maps the %s status', (status) => {
    expect(toRun(wire({ status })).status).toBe(status)
  })

  it.each(RUN_STAGES)('maps the %s stage', (stage) => {
    expect(toRun(wire({ current_stage: stage })).currentStage).toBe(stage)
  })

  it.each(RUN_FAILURE_REASONS)('maps the %s failure reason', (reason) => {
    expect(toRun(wire({ status: 'failed', failure_reason: reason, failed_at_stage: 'stage1' }))).toMatchObject({ failureReason: reason, failedAtStage: 'stage1' })
  })

  it('reads anything it does not know as the safe value, never as a grade or a done', () => {
    const r = toRun(wire({ status: 'exploding', current_stage: 'warp', failure_reason: 'cosmic', coherence: { verdict: 'perfect' }, outline: { state: 'weird', version: null, sections: [] }, sections: [{ ref: 'r', section_id: 's', state: 'done', evidence_tier: 'A+' }] }))
    expect(r).toMatchObject({ status: 'pending', currentStage: undefined, failureReason: 'internal', coherence: { verdict: 'not_computed' }, outline: { state: 'none', version: undefined } })
    expect(r.sections[0]).toMatchObject({ state: 'pending', evidenceTier: 'NOT_COMPUTED' })
  })

  it('defaults a sparse body', () => {
    const r = toRun({ generation_id: 'g', artefact_id: 'a' })
    expect(r).toMatchObject({ status: 'pending', progress: { total: 0, complete: 0, gap: 0, failed: 0 }, sections: [], establishedFacts: {}, scopeNarrowed: false, origin: 'original', outline: { state: 'none', sections: [] }, coherence: { verdict: 'not_computed' } })
    expect(toRun(wire({ progress: { complete: 'x' }, outline: null, established_facts: [] })).progress).toEqual({ total: 3, complete: 0, gap: 0, failed: 0 })
  })

  it('rejects a body without ids or with a section that has none', () => {
    expect(() => toRun(null)).toThrow(NetworkError)
    expect(() => toRun({ generation_id: 'g' })).toThrow(NetworkError)
    expect(() => toRun(wire({ sections: [{ ref: 'r' }] }))).toThrow(NetworkError)
  })

  it('maps a signal and a run handle', () => {
    expect(toSignal({ generation_id: 'g', artefact_id: 'a', status: 'generating', outline_state: 'approved', outline_version: 3 })).toEqual({ generationId: 'g', artefactId: 'a', status: 'generating', outlineState: 'approved', outlineVersion: 3 })
    expect(toSignal({ generation_id: 'g', artefact_id: 'a' })).toEqual({ generationId: 'g', artefactId: 'a', status: '', outlineState: '', outlineVersion: undefined })
    expect(() => toSignal({})).toThrow(NetworkError)
    expect(toHandle({ generation_id: 'g2', artefact_id: 'a', status: 'pending', domain_profile_version: 'dp', language_pack_version: 'lp', eligibility: { clamped: true, clamp_reason: 'profile' } })).toEqual({
      generationId: 'g2', artefactId: 'a', status: 'pending', domainProfileVersion: 'dp', languagePackVersion: 'lp', clamped: true, clampReason: 'profile',
    })
    expect(toHandle({ generation_id: 'g2', artefact_id: 'a' })).toMatchObject({ clamped: false, status: '' })
    expect(() => toHandle(undefined)).toThrow(NetworkError)
  })
})

describe('the run routes over the SDK client', () => {
  const o = () => ({ signal: new AbortController().signal })
  const signal = { generation_id: 'g-1', artefact_id: 'a-1', status: 'generating', outline_state: 'approved', outline_version: 2 }

  it('calls W-2, W-5, W-7, W-3, W-4 and A-5 with their paths and snake_case bodies', async () => {
    startPlatform()
    const seen: { m: string; p: string; body: unknown; key: string | null }[] = []
    const reply = (status: number, body: unknown) => async (r: Request) => {
      const text = await r.text()
      seen.push({ m: r.method, p: new URL(r.url).pathname, body: text ? JSON.parse(text) : undefined, key: r.headers.get('idempotency-key') })
      return Response.json(body, { status })
    }
    mockApi({
      'GET /v1/generations/:id': reply(200, wire()),
      'POST /v1/generations/:id/cancel': reply(202, { ...signal, status: 'cancelled' }),
      'POST /v1/generations/:id/resume': reply(202, signal),
      'POST /v1/generations/:id/outline/approve': reply(202, signal),
      'POST /v1/generations/:id/outline': reply(202, { ...signal, outline_state: 'revising', outline_version: 3 }),
      'POST /v1/artefacts/:id/regenerate': reply(202, { generation_id: 'g-2', artefact_id: 'a-1', status: 'pending', eligibility: { clamped: false }, domain_profile_version: 'dp', language_pack_version: 'lp' }),
    })
    const api = httpRuns(createApiClient({ mfe: 'drafting' }))
    expect((await api.get('g-1', o())).status).toBe('generating')
    expect((await api.cancel('g-1', 'changed my mind', o())).status).toBe('cancelled')
    await api.cancel('g-1', undefined, o())
    await api.resume('g-1', o())
    expect((await api.approveOutline('g-1', 2, o())).outlineVersion).toBe(2)
    const revised = await api.reviseOutline('g-1', 2, [{ ref: 'r1', type: 'delivery_plan' }, { ref: 'r9', type: 'pricing' }], o())
    expect(revised).toMatchObject({ outlineState: 'revising', outlineVersion: 3 })
    const handle = await api.regenerateDocument('a-1', { baseVersionId: 'v-1', instruction: 'Shorter', recipients: [{ kind: 'user', id: 'u1' }] }, { ...o(), idempotencyKey: 'key-1' })
    expect(handle.generationId).toBe('g-2')
    await api.regenerateDocument('a-1', { baseVersionId: 'v-1', recipients: [] }, o())

    expect(seen.map((s) => `${s.m} ${s.p}`)).toEqual([
      'GET /api/v1/generations/g-1',
      'POST /api/v1/generations/g-1/cancel',
      'POST /api/v1/generations/g-1/cancel',
      'POST /api/v1/generations/g-1/resume',
      'POST /api/v1/generations/g-1/outline/approve',
      'POST /api/v1/generations/g-1/outline',
      'POST /api/v1/artefacts/a-1/regenerate',
      'POST /api/v1/artefacts/a-1/regenerate',
    ])
    expect(seen[1]!.body).toEqual({ reason: 'changed my mind' })
    expect(seen[2]!.body).toEqual({})
    expect(seen[3]!.body).toEqual({})
    expect(seen[4]!.body).toEqual({ outline_version: 2 })
    expect(seen[5]!.body).toEqual({ outline_version: 2, sections: [{ ref: 'r1', type: 'delivery_plan' }, { ref: 'r9', type: 'pricing' }] })
    expect(seen[6]!.body).toEqual({ base_version_id: 'v-1', instruction: 'Shorter', recipients: [{ kind: 'user', id: 'u1' }] })
    expect(seen[6]!.key).toBe('key-1')
    expect(seen[7]!.body).toEqual({ base_version_id: 'v-1' })
    expect(seen[7]!.key).toBeTruthy()
  })

  it('passes problems through by their code', async () => {
    startPlatform()
    mockApi({
      'GET /v1/generations/:id': () => problemResponse(404, 'ARTEFACT_NOT_FOUND'),
      'POST /v1/generations/:id/resume': () => problemResponse(409, 'WORKFLOW_STATE_CONFLICT'),
      'POST /v1/generations/:id/outline/approve': () => problemResponse(409, 'WORKFLOW_STATE_CONFLICT'),
      'POST /v1/artefacts/:id/regenerate': () => problemResponse(403, 'PLAN_NOT_RECOGNISED'),
    })
    const api = httpRuns(createApiClient({ mfe: 'drafting' }))
    await expect(api.get('g', o())).rejects.toMatchObject({ errorCode: 'ARTEFACT_NOT_FOUND' })
    await expect(api.resume('g', o())).rejects.toMatchObject({ errorCode: 'WORKFLOW_STATE_CONFLICT' })
    await expect(api.approveOutline('g', 1, o())).rejects.toBeInstanceOf(ProblemError)
    await expect(api.regenerateDocument('a', { baseVersionId: 'v' }, o())).rejects.toMatchObject({ errorCode: 'PLAN_NOT_RECOGNISED' })
  })
})
