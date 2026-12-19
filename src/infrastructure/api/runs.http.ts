import type { ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { Runs } from '../../application/ports/runs'
import { OUTLINE_STATES, RUN_FAILURE_REASONS, RUN_STAGES, RUN_STATUSES, SECTION_STATES } from '../../domain/entities/drafting'
import { COHERENCE_VERDICTS, type Run, type RunHandle, type RunOutline, type RunProgress, type RunSection, type RunSignal } from '../../domain/entities/run'
import { snakeize } from './generationStream.http'
import { toTier } from './artefacts.http'

const obj = (v: unknown): Record<string, unknown> | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const count = (v: unknown): number => num(v) ?? 0
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const malformed = (what: string) => new NetworkError(false, `malformed-${what}`)
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | undefined => list.find((x) => x === v)

function toOutline(raw: unknown): RunOutline {
  const o = obj(raw) ?? {}
  return {
    state: oneOf(OUTLINE_STATES, o.state) ?? 'none',
    version: num(o.version),
    sections: arr(o.sections).flatMap((s) => {
      const e = obj(s)
      const ref = str(e?.ref)
      const type = str(e?.type)
      return ref && type ? [{ ref, type }] : []
    }),
    readyAt: str(o.ready_at),
    gateExpiresAt: str(o.gate_expires_at),
  }
}

function toSection(raw: unknown): RunSection {
  const s = obj(raw)
  const ref = str(s?.ref)
  const sectionId = str(s?.section_id)
  if (!s || !ref || !sectionId) throw malformed('run-section')
  return {
    ref,
    sectionId,
    // An unknown state reads as pending: it never becomes a grade or a done.
    state: oneOf(SECTION_STATES, s.state) ?? 'pending',
    evidenceTier: s.evidence_tier ? toTier(s.evidence_tier) : undefined,
    gapReason: str(s.gap_reason),
    failureReason: str(s.failure_reason),
    flaggedForReview: s.flagged_for_review === true,
    sectionVersionNo: num(s.section_version_no),
    sectionVersionId: str(s.section_version_id),
    retrievalSetId: str(s.retrieval_set_id),
  }
}

/** W-2. `established_facts` keys are fact keys (data): read as they come, never case-mapped. */
export function toRun(raw: unknown): Run {
  const r = obj(raw)
  const generationId = str(r?.generation_id)
  const artefactId = str(r?.artefact_id)
  if (!r || !generationId || !artefactId) throw malformed('run')
  const p = obj(r.progress) ?? {}
  const sections = arr(r.sections).map(toSection)
  const progress: RunProgress = {
    total: num(p.total) ?? sections.length,
    complete: count(p.complete),
    gap: count(p.gap),
    failed: count(p.failed),
  }
  const c = obj(r.coherence) ?? {}
  const facts = obj(r.established_facts) ?? {}
  return {
    generationId,
    artefactId,
    status: oneOf(RUN_STATUSES, r.status) ?? 'pending',
    currentStage: oneOf(RUN_STAGES, r.current_stage),
    failureReason: r.failure_reason ? (oneOf(RUN_FAILURE_REASONS, r.failure_reason) ?? 'internal') : undefined,
    failedAtStage: str(r.failed_at_stage),
    progress,
    outline: toOutline(r.outline),
    sections,
    establishedFacts: Object.fromEntries(Object.entries(facts).filter((e): e is [string, string] => typeof e[1] === 'string')),
    coherence: { verdict: oneOf(COHERENCE_VERDICTS, c.verdict) ?? 'not_computed', computedAt: str(c.computed_at) },
    scopeNarrowed: r.scope_narrowed === true,
    origin: str(r.origin) ?? 'original',
  }
}

export function toSignal(raw: unknown): RunSignal {
  const s = obj(raw)
  const generationId = str(s?.generation_id)
  const artefactId = str(s?.artefact_id)
  if (!s || !generationId || !artefactId) throw malformed('run-signal')
  return { generationId, artefactId, status: str(s.status) ?? '', outlineState: str(s.outline_state) ?? '', outlineVersion: num(s.outline_version) }
}

export function toHandle(raw: unknown): RunHandle {
  const h = obj(raw)
  const generationId = str(h?.generation_id)
  const artefactId = str(h?.artefact_id)
  if (!h || !generationId || !artefactId) throw malformed('run-handle')
  const e = obj(h.eligibility) ?? {}
  return {
    generationId,
    artefactId,
    status: str(h.status) ?? '',
    domainProfileVersion: str(h.domain_profile_version),
    languagePackVersion: str(h.language_pack_version),
    clamped: e.clamped === true,
    clampReason: str(e.clamp_reason),
  }
}

/** W-2, W-3, W-4, W-5, W-7 and A-5 over the SDK ApiClient. R&G re-resolves the caller's access on every call. */
export function httpRuns(api: ApiClient): Runs {
  return {
    async get(id, o) {
      return toRun((await api.get<unknown>('/v1/generations/:id', { params: { id }, signal: o.signal })).data)
    },
    async cancel(id, reason, o) {
      const res = await api.post<unknown>('/v1/generations/:id/cancel', { params: { id }, body: reason ? { reason } : {}, signal: o.signal })
      return toSignal(res.data)
    },
    async resume(id, o) {
      return toSignal((await api.post<unknown>('/v1/generations/:id/resume', { params: { id }, body: {}, signal: o.signal })).data)
    },
    async approveOutline(id, outlineVersion, o) {
      const res = await api.post<unknown>('/v1/generations/:id/outline/approve', { params: { id }, body: snakeize({ outlineVersion }), signal: o.signal })
      return toSignal(res.data)
    },
    async reviseOutline(id, outlineVersion, sections, o) {
      const res = await api.post<unknown>('/v1/generations/:id/outline', {
        params: { id },
        body: snakeize({ outlineVersion, sections: sections.map(({ ref, type }) => ({ ref, type })) }),
        signal: o.signal,
      })
      return toSignal(res.data)
    },
    async regenerateDocument(artefactId, body, o) {
      const res = await api.post<unknown>('/v1/artefacts/:id/regenerate', {
        params: { id: artefactId },
        body: snakeize({
          baseVersionId: body.baseVersionId,
          ...(body.instruction ? { instruction: body.instruction } : {}),
          ...(body.recipients?.length ? { recipients: body.recipients } : {}),
        }),
        signal: o.signal,
        ...(o.idempotencyKey ? { idempotencyKey: o.idempotencyKey } : {}),
      })
      return toHandle(res.data)
    },
  }
}
