// A GenerationStream that yields exactly R&G's frames (LLM spec §2.2), with delays, so the UI is built
// against the real contract. The scenario is chosen by the composition root; standalone reads `?aiCase=`.
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ArtefactContent } from '../../application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../application/ports/generationStream'
import type { VerdictFrame } from '../../domain/entities/generation'

export const SCENARIOS = [
  'normal', 'supported', 'notGraded', 'blocking', 'refusal', 'errorFrame', 'drop', 'degraded', 'clamped',
  'factConflict', 'secondDraft', 'noCitationMap', 'requiredInputMissing', 'quota', 'notPermitted', 'keyConflict', 'overBudget',
] as const
export type Scenario = (typeof SCENARIOS)[number]

const TEXT = [
  'The proposed implementation ',
  'approach follows a phased ',
  'delivery model covering discovery, ',
  'build and transition activities [c-01].',
]

const verdict = (over: Partial<VerdictFrame> = {}): VerdictFrame => ({
  artefactId: 'art-1',
  generationId: 'gen-1',
  artefactVersionId: 'av-1',
  versionNo: 1,
  sectionVersionNo: 1,
  citationMap: { 'c-01': 'ch-1' },
  retrievalSetId: 'rs-1',
  citations: [
    { claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['ch-1'], tierDecided: 'deterministic' },
    { claimOrdinal: 2, outcome: 'supported', citedChunkIds: ['ch-2'], tierDecided: 'deterministic' },
  ],
  groundedness: { supported: 18, unsupported: 0, miscited: 0, gaps: 0, tiersRun: ['deterministic'] },
  completeness: { verdict: 'complete', missedItems: [] },
  evidenceTier: 'SUPPORTED',
  eligibility: { state: 'GENERATABLE', requestedMode: 'assistance', effectiveMode: 'assistance', clamped: false },
  degradationMarkers: [],
  delivery: 'delivered',
  ...over,
})

function problem(status: number, code: string, title: string, ext: Record<string, unknown> = {}, retryAfterSeconds?: number) {
  return new ProblemError(
    { type: `https://errors.example/${code.toLowerCase()}`, title, status, errorCode: code, extensions: ext },
    retryAfterSeconds === undefined ? {} : { retryAfterSeconds },
  )
}

const BEFORE_FIRST_BYTE: Partial<Record<Scenario, () => ProblemError>> = {
  requiredInputMissing: () =>
    problem(422, 'REQUIRED_INPUT_MISSING', 'Required input is missing', {
      missingRoles: ['project_manager'], unresolvedEntities: [], emptyCollections: ['past_projects'],
    }),
  quota: () => problem(429, 'QUOTA_EXHAUSTED', 'AI allowance used up', {}, 3600),
  notPermitted: () => problem(403, 'GENERATION_NOT_PERMITTED', 'Generation is not permitted'),
  keyConflict: () => problem(409, 'IDEMPOTENCY_KEY_CONFLICT', 'A request with this key is in flight', { generationId: 'gen-1' }),
  overBudget: () => problem(413, 'USER_INPUT_OVER_BUDGET', 'The instruction is too long'),
}

type Frames = { text: number; end: StreamEvent | 'drop' }

function plan(s: Scenario): Frames {
  switch (s) {
    case 'supported': return { text: 4, end: { kind: 'verdict', frame: verdict() } }
    case 'notGraded':
      return { text: 4, end: { kind: 'verdict', frame: verdict({ evidenceTier: 'NOT_COMPUTED', citations: [], groundedness: { supported: 0, unsupported: 0, miscited: 0, gaps: 0, tiersRun: [] }, completeness: { verdict: 'not_computed', missedItems: [] } }) } }
    case 'blocking': return { text: 0, end: { kind: 'verdict', frame: verdict({ delivery: 'delivered' }) } }
    case 'refusal':
      return { text: 0, end: { kind: 'verdict', frame: verdict({ evidenceTier: 'INSUFFICIENT', citations: [], refusal: { reason: 'insufficient_evidence' } }) } }
    case 'errorFrame':
      return { text: 2, end: { kind: 'error', problem: problem(503, 'INFERENCE_UNAVAILABLE', 'The AI service is unavailable') } }
    case 'drop': return { text: 2, end: 'drop' }
    case 'degraded':
      return { text: 4, end: { kind: 'verdict', frame: verdict({ degradationMarkers: [{ stage: 'embed', reason: 'quota_refused', appliedFallback: 'lexical_only' }], disclaimerRef: 'disc-legal-1' }) } }
    case 'clamped': return { text: 4, end: { kind: 'verdict', frame: verdict({ evidenceTier: 'PARTIAL', eligibility: { state: 'GENERATABLE', requestedMode: 'automation', effectiveMode: 'assistance', clamped: true, clampReason: 'profile_not_validated' } }) } }
    // A second draft: the section number (2) has moved on from the artefact version (1).
    case 'secondDraft': return { text: 4, end: { kind: 'verdict', frame: verdict({ sectionVersionNo: 2 }) } }
    case 'noCitationMap': return { text: 4, end: { kind: 'verdict', frame: verdict({ citationMap: undefined }) } }
    case 'factConflict':
      return { text: 4, end: { kind: 'verdict', frame: verdict({ factConflict: { conflictId: 'fc-1', factKey: 'contract_duration', establishedValue: '24 months', establishedBySectionId: 'sec-scope', instructionValue: '36 months', choices: ['keep_established', 'update_fact', 'dismiss'] } }) } }
    default:
      return {
        text: 4,
        end: {
          kind: 'verdict',
          frame: verdict({
            evidenceTier: 'PARTIAL',
            citations: [
              { claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['ch-1'] },
              { claimOrdinal: 2, outcome: 'miscited', citedChunkIds: ['ch-2'], correctedChunkIds: ['ch-7'] },
              { claimOrdinal: 3, outcome: 'unsupported', citedChunkIds: [] },
            ],
            groundedness: { supported: 17, unsupported: 1, miscited: 1, gaps: 0, tiersRun: ['deterministic', 'judge'] },
            completeness: { verdict: 'partial', missedItems: ['Describe the transition plan'] },
          }),
        },
      }
  }
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (ms <= 0 || signal.aborted) return resolve()
    const id = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(id); resolve() }, { once: true })
  })

export type FixtureOptions = {
  /** Read on every call, so a standalone page can change it with `?aiCase=`. */
  scenario?: () => Scenario
  delayMs?: number
}

export function fixtureGenerationStream(options: FixtureOptions = {}): GenerationStream {
  const delayMs = options.delayMs ?? 280
  const dropped = new Set<string>()

  function open(key: string | undefined, signal: AbortSignal, regenerate = false): Promise<AsyncIterable<StreamEvent>> {
    const scenario = options.scenario?.() ?? 'normal'
    const refuse = BEFORE_FIRST_BYTE[scenario]
    if (refuse) return Promise.reject(refuse())
    // A-6: no artefact version, a section version, and the prior one it replaces.
    const a6 = { versionNo: undefined, sectionVersionNo: 3, priorSectionVersionId: 'sv-2', sectionVersionId: 'sv-3' }
    // A replay of a dropped request: one verdict flagged `replay`, no text (read it with A-9).
    if (key && dropped.has(key)) {
      dropped.delete(key)
      return Promise.resolve((async function* (): AsyncGenerator<StreamEvent> {
        yield { kind: 'verdict', frame: verdict({ replay: true, ...(regenerate ? a6 : {}) }) }
      })())
    }
    const p = plan(regenerate && scenario !== 'factConflict' ? 'normal' : scenario)
    return Promise.resolve((async function* (): AsyncGenerator<StreamEvent> {
      for (let i = 0; i < p.text; i += 1) {
        await sleep(delayMs, signal)
        if (signal.aborted) return
        yield { kind: 'draft', frame: { delta: TEXT[i]!, citationRefs: i === 1 ? ['c-01'] : [] } }
      }
      await sleep(delayMs, signal)
      if (signal.aborted) return
      if (p.end === 'drop') {
        if (key) dropped.add(key)
        throw new NetworkError(false, 'fixture')
      }
      yield regenerate && p.end.kind === 'verdict' ? { kind: 'verdict', frame: { ...p.end.frame, ...a6 } } : p.end
    })())
  }

  return {
    answer: (_b, o) => open(o.idempotencyKey, o.signal),
    draft: (_b, o) => open(o.idempotencyKey, o.signal),
    regenerateSection: (_id, _ref, _b, o) => open(undefined, o.signal, true),
    resolveFactConflict: () => Promise.resolve({ proceeds: true, flaggedSectionIds: ['sec-scope'] }),
  }
}

/** A-9 for the fixture: the text the scripted stream produces. */
export function fixtureArtefactContent(): ArtefactContent {
  return { read: () => Promise.resolve(TEXT.join('')) }
}

/**
 * Chooses per call: the real adapter when the runtime flag `drafting.ai.live` is on, the fixture otherwise.
 * Read on every call so a flag that arrives with a late session context applies without a reload.
 */
export function switchedGenerationStream(live: () => GenerationStream, fixture: GenerationStream, isLive: () => boolean): GenerationStream {
  const pick = () => (isLive() ? live() : fixture)
  return {
    answer: (b, o) => pick().answer(b, o),
    draft: (b, o) => pick().draft(b, o),
    regenerateSection: (id, ref, b, o) => pick().regenerateSection(id, ref, b, o),
    resolveFactConflict: (id, ref, b, o) => pick().resolveFactConflict(id, ref, b, o),
  }
}

export function switchedArtefactContent(live: () => ArtefactContent, fixture: ArtefactContent, isLive: () => boolean): ArtefactContent {
  return { read: (a, r, v, o) => (isLive() ? live() : fixture).read(a, r, v, o) }
}

/** Standalone only: `?aiCase=<scenario>` picks the case; an unknown value means `normal`. */
export function scenarioFromQuery(search: string): Scenario {
  const value = new URLSearchParams(search).get('aiCase')
  return (SCENARIOS as readonly string[]).includes(value ?? '') ? (value as Scenario) : 'normal'
}

let queryScenarios = false
/** Called by the standalone entry only (main.tsx): inside the shell the page URL never picks a case. */
export function enableQueryScenarios() {
  queryScenarios = true
}

export function defaultScenario(): Scenario {
  return queryScenarios ? scenarioFromQuery(window.location.search) : 'normal'
}
