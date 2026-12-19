import { describe, expect, it } from 'vitest'
import { RUN_FAILURE_REASONS, RUN_STAGES, RUN_STATUSES, SECTION_STATES, OUTLINE_STATES } from '../../../src/domain/entities/drafting'
import { FIXTURE_RUNS, fixtureOutlineCatalogue, fixtureRuns } from '../../../src/infrastructure/fixtures/runs'

const o = () => ({ signal: new AbortController().signal })

describe('the run fixtures cover every state the screens render', () => {
  it('has a run for every status, section state, stage and outline state, and the failure reasons it can show', () => {
    expect(new Set(FIXTURE_RUNS.map((r) => r.status))).toEqual(new Set(RUN_STATUSES))
    expect(new Set(FIXTURE_RUNS.flatMap((r) => r.sections.map((s) => s.state)))).toEqual(new Set(SECTION_STATES))
    expect(new Set(FIXTURE_RUNS.map((r) => r.currentStage).filter(Boolean))).toEqual(new Set(RUN_STAGES))
    expect(new Set(FIXTURE_RUNS.map((r) => r.outline.state))).toEqual(new Set(OUTLINE_STATES))
    const reasons = FIXTURE_RUNS.map((r) => r.failureReason).filter(Boolean)
    expect(reasons).toEqual(expect.arrayContaining(['quota_exhausted', 'tenant_suspended', 'gate_expired', 'inference_unavailable']))
    for (const r of reasons) expect(RUN_FAILURE_REASONS).toContain(r)
    expect(FIXTURE_RUNS.some((r) => r.scopeNarrowed)).toBe(true)
    expect(new Set(FIXTURE_RUNS.map((r) => r.coherence.verdict))).toEqual(new Set(['not_computed', 'consistent', 'conflicted']))
    expect(FIXTURE_RUNS.some((r) => Object.keys(r.establishedFacts).length > 0)).toBe(true)
  })

  it('keeps the counts consistent with the sections', () => {
    for (const r of FIXTURE_RUNS) expect(r.progress.total).toBe(r.sections.length)
  })
})

describe('the fixture adapter', () => {
  it('reads a copy and says 404 for an unknown run', async () => {
    const runs = fixtureRuns()
    const a = await runs.get('gen-tech-1', o())
    a.status = 'failed'
    expect((await runs.get('gen-tech-1', o())).status).toBe('awaiting_outline_approval')
    await expect(runs.get('nope', o())).rejects.toMatchObject({ errorCode: 'ARTEFACT_NOT_FOUND', status: 404 })
  })

  it('approves the version shown, and answers 409 for a stale one or a run that is not at the gate', async () => {
    const runs = fixtureRuns()
    await expect(runs.approveOutline('gen-tech-1', 9, o())).rejects.toMatchObject({ errorCode: 'WORKFLOW_STATE_CONFLICT' })
    expect(await runs.approveOutline('gen-tech-1', 1, o())).toMatchObject({ status: 'generating', outlineState: 'approved' })
    expect((await runs.get('gen-tech-1', o())).status).toBe('generating')
    await expect(runs.approveOutline('gen-tech-1', 1, o())).rejects.toMatchObject({ errorCode: 'WORKFLOW_STATE_CONFLICT' })
  })

  it('revises the outline to a new version', async () => {
    const runs = fixtureRuns()
    const signal = await runs.reviseOutline('gen-tech-1', 1, [{ ref: 'pricing', type: 'pricing' }], o())
    expect(signal.outlineVersion).toBe(2)
    const run = await runs.get('gen-tech-1', o())
    expect(run.outline).toMatchObject({ version: 2, sections: [{ ref: 'pricing', type: 'pricing' }] })
    expect(run.progress.total).toBe(1)
    await expect(runs.reviseOutline('gen-tech-1', 1, [], o())).rejects.toMatchObject({ status: 409 })
  })

  it('cancels a live run, and refuses to cancel an ended one', async () => {
    const runs = fixtureRuns()
    expect((await runs.cancel('gen-generating', undefined, o())).status).toBe('cancelled')
    await expect(runs.cancel('gen-generating', undefined, o())).rejects.toMatchObject({ errorCode: 'WORKFLOW_STATE_CONFLICT' })
    await expect(runs.cancel('gen-finished', 'x', o())).rejects.toMatchObject({ status: 409 })
    await expect(runs.cancel('gen-failed', 'x', o())).rejects.toMatchObject({ status: 409 })
  })

  it('resumes a pause on quota only', async () => {
    const runs = fixtureRuns()
    expect(await runs.resume('gen-quota', o())).toMatchObject({ status: 'generating' })
    expect((await runs.get('gen-quota', o())).failureReason).toBeUndefined()
    await expect(runs.resume('gen-suspended-tenant', o())).rejects.toMatchObject({ errorCode: 'WORKFLOW_STATE_CONFLICT' })
    await expect(runs.resume('gen-generating', o())).rejects.toMatchObject({ status: 409 })
  })

  it('regenerates into a new pending run of the same artefact', async () => {
    const runs = fixtureRuns()
    const h = await runs.regenerateDocument('art-1', { baseVersionId: 'av-3' }, o())
    expect(h).toMatchObject({ generationId: 'gen-regen-1', artefactId: 'art-1', status: 'pending', clamped: false })
    expect(await runs.get('gen-regen-1', o())).toMatchObject({ status: 'pending', origin: 'regeneration' })
    expect((await runs.regenerateDocument('art-1', { baseVersionId: 'av-3' }, o())).generationId).toBe('gen-regen-2')
  })

  it('stands in for Tender: labels and the Deliverable skeleton', async () => {
    const c = await fixtureOutlineCatalogue().read('tender-1', o())
    expect(c.labels.risk_matrix).toBe('Risk matrix')
    expect(c.skeleton).toContain('pricing')
  })
})
