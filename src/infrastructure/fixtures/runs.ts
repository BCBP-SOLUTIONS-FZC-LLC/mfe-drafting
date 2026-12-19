// W-2 and the run actions for the fixture adapter: one run for every status, with the section states, failure
// reasons and outline states the screens must render. State lives in the instance: acting on a run changes what
// the next read returns, so the screen behaves end to end with `drafting.ai.live` off.
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { OutlineCatalogue, Runs } from '../../application/ports/runs'
import type { Run, RunHandle, RunSection, RunSignal } from '../../domain/entities/run'

const problem = (status: number, errorCode: string) =>
  new ProblemError({ type: `https://errors.example/${errorCode.toLowerCase()}`, title: errorCode, status, errorCode, extensions: {} })

/** The fixture artefact (A-1 to A-4 fixtures know `art-1`), so Sections and Details can read it. */
const ARTEFACT = 'art-1'

const row = (ref: string, n: number, over: Partial<RunSection> = {}): RunSection => ({
  ref,
  sectionId: `sec-id-${n}`,
  state: 'pending',
  flaggedForReview: false,
  ...over,
})
const done = (ref: string, n: number, over: Partial<RunSection> = {}) =>
  row(ref, n, { state: 'complete', evidenceTier: 'SUPPORTED', sectionVersionNo: 2, sectionVersionId: `sv-${n}`, retrievalSetId: 'rs-1', ...over })

const counts = (sections: readonly RunSection[]) => ({
  total: sections.length,
  complete: sections.filter((s) => s.state === 'complete').length,
  gap: sections.filter((s) => s.state === 'gap').length,
  failed: sections.filter((s) => s.state === 'failed').length,
})

const run = (id: string, over: Partial<Run> = {}): Run => {
  const sections = over.sections ?? []
  return {
    generationId: id,
    artefactId: ARTEFACT,
    status: 'generating',
    currentStage: 'stage2',
    progress: counts(sections),
    outline: { state: 'approved', version: 2, sections: sections.map((s) => ({ ref: s.ref, type: s.ref })) },
    sections,
    establishedFacts: {},
    coherence: { verdict: 'not_computed' },
    scopeNarrowed: false,
    origin: 'original',
    ...over,
  }
}

const OUTLINE = ['executive_summary', 'organization_profile', 'technical_approach', 'delivery_plan', 'risk_matrix'].map((t) => ({ ref: t, type: t }))
const ASSEMBLY = [done('sec-method', 1, { sectionVersionNo: 2 }), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)]

/** Every run the fixture knows. `gen-tech-1`, `gen-quota` and `gen-finished` are the ones the overview lists. */
export const FIXTURE_RUNS: readonly Run[] = [
  run('gen-tech-1', {
    status: 'awaiting_outline_approval',
    currentStage: 'outline',
    outline: { state: 'ready', version: 1, sections: OUTLINE, readyAt: '2026-12-18T09:00:00Z', gateExpiresAt: '2030-01-15T00:00:00Z' },
    sections: OUTLINE.map((e, i) => row(e.ref, i + 10)),
  }),
  run('gen-quota', {
    status: 'suspended',
    failureReason: 'quota_exhausted',
    sections: [done('sec-method', 1), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)],
  }),
  run('gen-finished', {
    status: 'complete',
    currentStage: 'coherence',
    coherence: { verdict: 'consistent', computedAt: '2026-12-18T10:00:00Z' },
    establishedFacts: { access_method: 'crane', programme_length: '18 months' },
    sections: [
      done('sec-method', 1, { evidenceTier: 'PARTIAL' }),
      row('sec-team', 2, { state: 'gap', gapReason: 'insufficient_twice' }),
      row('sec-risk', 3, { state: 'failed', failureReason: 'inference_unavailable' }),
    ],
  }),
  run('gen-pending', { status: 'pending', currentStage: undefined, outline: { state: 'none', sections: [] }, sections: [] }),
  run('gen-outline-building', { status: 'outline_building', currentStage: 'outline', outline: { state: 'building', version: 1, sections: [] }, sections: [] }),
  run('gen-outline-revising', {
    status: 'outline_building',
    currentStage: 'outline',
    outline: { state: 'revising', version: 2, sections: OUTLINE },
    sections: [],
  }),
  run('gen-generating', {
    currentStage: 'stage1',
    establishedFacts: { access_method: 'crane' },
    sections: [done('sec-method', 1, { flaggedForReview: true }), row('sec-team', 2, { state: 'generating' }), row('sec-risk', 3)],
  }),
  run('gen-extracting', { status: 'generating', currentStage: 'extract', sections: ASSEMBLY }),
  run('gen-suspended-tenant', { status: 'suspended', failureReason: 'tenant_suspended', sections: ASSEMBLY }),
  run('gen-failed', { status: 'failed', failureReason: 'inference_unavailable', failedAtStage: 'stage2', sections: ASSEMBLY }),
  run('gen-failed-gate', {
    status: 'failed',
    failureReason: 'gate_expired',
    failedAtStage: 'outline',
    currentStage: 'outline',
    outline: { state: 'ready', version: 1, sections: OUTLINE, readyAt: '2026-12-01T09:00:00Z', gateExpiresAt: '2026-12-08T09:00:00Z' },
    sections: [],
  }),
  run('gen-cancelled', { status: 'cancelled', sections: ASSEMBLY }),
  run('gen-scope-narrowed', {
    status: 'complete',
    currentStage: 'coherence',
    scopeNarrowed: true,
    coherence: { verdict: 'conflicted', computedAt: '2026-12-18T10:00:00Z' },
    establishedFacts: { access_method: 'crane' },
    sections: [done('sec-method', 1, { flaggedForReview: true }), done('sec-team', 2, { evidenceTier: undefined }), row('sec-risk', 3, { state: 'gap', gapReason: 'insufficient_twice' })],
  }),
]

export function fixtureRuns(seed: readonly Run[] = FIXTURE_RUNS): Runs {
  const store = new Map(seed.map((r) => [r.generationId, structuredClone(r)]))
  let regenerations = 0
  const find = (id: string): Run => {
    const r = store.get(id)
    if (!r) throw problem(404, 'ARTEFACT_NOT_FOUND')
    return r
  }
  const signal = (r: Run): RunSignal => ({ generationId: r.generationId, artefactId: r.artefactId, status: r.status, outlineState: r.outline.state, outlineVersion: r.outline.version })
  const gate = (r: Run, version: number) => {
    if (r.status !== 'awaiting_outline_approval' || r.outline.version !== version) throw problem(409, 'WORKFLOW_STATE_CONFLICT')
  }
  return {
    get: async (id) => structuredClone(find(id)),
    async cancel(id) {
      const r = find(id)
      if (r.status === 'complete' || r.status === 'failed' || r.status === 'cancelled') throw problem(409, 'WORKFLOW_STATE_CONFLICT')
      r.status = 'cancelled'
      return signal(r)
    },
    async resume(id) {
      const r = find(id)
      // The quota is still used up (the fixture has no quota to restore), or the run is not paused on it.
      if (r.status !== 'suspended' || r.failureReason !== 'quota_exhausted') throw problem(409, 'WORKFLOW_STATE_CONFLICT')
      r.status = 'generating'
      r.failureReason = undefined
      return signal(r)
    },
    async approveOutline(id, version) {
      const r = find(id)
      gate(r, version)
      r.status = 'generating'
      r.currentStage = 'stage1'
      r.outline = { ...r.outline, state: 'approved' }
      return signal(r)
    },
    async reviseOutline(id, version, sections) {
      const r = find(id)
      gate(r, version)
      // The workflow loops back to outline construction; the fixture rebuilds at once, so the next read is ready again.
      r.outline = { ...r.outline, version: version + 1, sections: sections.map((s) => ({ ...s })) }
      r.sections = sections.map((s, i) => row(s.ref, 100 + i))
      r.progress = counts(r.sections)
      return signal(r)
    },
    async regenerateDocument(artefactId): Promise<RunHandle> {
      regenerations += 1
      const next = run(`gen-regen-${regenerations}`, { artefactId, status: 'pending', currentStage: undefined, origin: 'regeneration', outline: { state: 'none', sections: [] }, sections: [] })
      store.set(next.generationId, next)
      return { generationId: next.generationId, artefactId, status: 'pending', domainProfileVersion: 'dp-1', languagePackVersion: 'lp-1', clamped: false }
    },
  }
}

const TYPE_LABELS: Record<string, string> = {
  executive_summary: 'Executive summary',
  organization_profile: 'Organisation profile',
  technical_approach: 'Technical approach',
  delivery_plan: 'Delivery plan',
  risk_matrix: 'Risk matrix',
  pricing: 'Pricing',
  assumptions: 'Assumptions',
  exclusions: 'Exclusions',
  method_statement: 'Method statement',
  team: 'Team and resources',
}

/** Stands in for Tender's Domain Profile labels and Deliverable skeleton until Tender has an API (blocked on Tender). */
export function fixtureOutlineCatalogue(): OutlineCatalogue {
  return { read: async () => ({ labels: TYPE_LABELS, skeleton: Object.keys(TYPE_LABELS) }) }
}
