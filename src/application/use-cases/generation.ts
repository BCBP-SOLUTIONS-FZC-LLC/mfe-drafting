// The stream state machine (LLM spec §7.2). Framework-free: the drawer reads it with useSyncExternalStore.
//   connecting -> blocking (open, no text yet) -> phase1 (text arriving) -> verified | refused | unverified
//   plus failed-before-start (a problem before the first byte).
import { newRequestId } from '@bcbp-solutions-fzc-llc/frontend-sdk/core'
import { isProblemError, type ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ArtefactContent } from '../ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../ports/generationStream'
import type {
  AnswerRequest,
  DraftRequest,
  FactResolution,
  RegenerateRequest,
  VerdictFrame,
} from '../../domain/entities/generation'

export type GenerationRequest =
  | { kind: 'answer'; body: AnswerRequest }
  | { kind: 'draft'; body: DraftRequest }
  | { kind: 'regenerate'; artefactId: string; ref: string; body: RegenerateRequest }

export type GenerationKind = GenerationRequest['kind']

export type UnverifiedReason = 'dropped' | 'stopped' | 'error'

/** Whether `text` of a verified result is the full verified text: a replayed verdict carries none (A-9). */
export type TextState = 'ready' | 'loading' | 'unavailable'

export type GenerationResult = 'verified' | 'refused' | 'error' | 'dropped' | 'stopped' | 'failed'

export type GenerationState =
  | { status: 'idle' }
  | { status: 'connecting' }
  | { status: 'blocking' }
  | { status: 'phase1'; text: string; citationRefs: readonly string[] }
  | { status: 'verified'; text: string; textState: TextState; verdict: VerdictFrame }
  | { status: 'refused'; verdict: VerdictFrame }
  | { status: 'unverified'; text: string; reason: UnverifiedReason; problem?: ProblemError; waiting?: boolean }
  /** No problem: the call timed out or got no response. */
  | { status: 'failed-before-start'; problem?: ProblemError }

export type SessionOptions = {
  /** Reads a replayed verdict's text (A-9). Without it a replayed result has no text. */
  content?: ArtefactContent
  /** Finds the ref of an R-2 answer's one section (A-4 `items[0].section_id`), so a replayed answer can be read with A-9. */
  answerRef?: (artefactId: string, o: { signal: AbortSignal }) => Promise<string | undefined>
  /** Waits before each re-send of a replay that met "still generating". Total wait is capped by maxWaitMs. */
  backoffMs?: readonly number[]
  maxWaitMs?: number
  newKey?: () => string
  onFinished?: (kind: GenerationKind, result: GenerationResult) => void
}

export type ResolveOutcome = { ok: true; flaggedSectionIds: readonly string[] } | { ok: false; problem?: ProblemError }

const isInFlight = (p: ProblemError) =>
  p.status === 409 && (p.extensions.generationId !== undefined || p.extensions.generation_id !== undefined)

export class GenerationSession {
  private state: GenerationState = { status: 'idle' }
  private listeners = new Set<() => void>()
  private controller: AbortController | null = null
  private last: { req: GenerationRequest; key: string } | null = null
  private run = 0
  private readonly port: GenerationStream
  private readonly content: ArtefactContent | undefined
  private readonly answerRef: SessionOptions['answerRef']
  private readonly onFinished: SessionOptions['onFinished']
  private readonly backoff: readonly number[]
  private readonly maxWait: number
  private readonly newKey: () => string

  constructor(port: GenerationStream, o: SessionOptions = {}) {
    this.port = port
    this.content = o.content
    this.answerRef = o.answerRef
    this.onFinished = o.onFinished
    this.backoff = o.backoffMs ?? [2000, 4000, 8000]
    this.maxWait = o.maxWaitMs ?? 30_000
    this.newKey = o.newKey ?? newRequestId
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => {
      this.listeners.delete(l)
    }
  }
  getState = () => this.state

  /** One stream at a time (LLM-UX-8). */
  get active() {
    const s = this.state
    return s.status === 'connecting' || s.status === 'blocking' || s.status === 'phase1' || (s.status === 'unverified' && Boolean(s.waiting))
  }

  /** A new intent: a new idempotency key. */
  start(req: GenerationRequest): Promise<void> {
    if (this.active) return Promise.resolve()
    this.last = { req, key: this.newKey() }
    return this.open('')
  }

  /** Try again after an error frame or a refusal: a new intent, so a new key. */
  retry(): Promise<void> {
    if (this.active || !this.last) return Promise.resolve()
    this.last = { ...this.last, key: this.newKey() }
    return this.open('')
  }

  /** After a drop: the same request with the same key. The verdict comes back with `replay: true`. */
  replay(): Promise<void> {
    if (this.active || !this.last) return Promise.resolve()
    const prior = this.state.status === 'unverified' ? this.state.text : ''
    return this.replayWithBackoff(prior)
  }

  /** Aborts the signal and keeps the text, labelled stopped. The AI may still finish in the background. */
  stop() {
    if (!this.controller || !this.last) return
    const text = this.currentText()
    this.run += 1
    this.controller.abort()
    this.controller = null
    this.set({ status: 'unverified', text, reason: 'stopped' })
    this.report('stopped')
  }

  reset() {
    this.run += 1
    this.controller?.abort()
    this.controller = null
    this.last = null
    this.set({ status: 'idle' })
  }

  /**
   * A-7. keep_established and update_fact then regenerate as a new request; dismiss changes nothing.
   * Only a regenerate that returned a fact conflict can be resolved.
   */
  async resolveFactConflict(resolution: FactResolution): Promise<ResolveOutcome> {
    const s = this.state
    const req = this.last?.req
    if (s.status !== 'verified' || !s.verdict.factConflict || req?.kind !== 'regenerate') return { ok: false }
    const controller = new AbortController()
    try {
      const res = await this.port.resolveFactConflict(
        req.artefactId,
        req.ref,
        { conflictId: s.verdict.factConflict.conflictId, resolution },
        { signal: controller.signal },
      )
      if (resolution === 'dismiss' || !res.proceeds) {
        this.set({ ...s, verdict: { ...s.verdict, factConflict: undefined } })
      } else {
        await this.retry()
      }
      return { ok: true, flaggedSectionIds: res.flaggedSectionIds }
    } catch (error) {
      return isProblemError(error) ? { ok: false, problem: error } : { ok: false }
    }
  }

  private currentText() {
    const s = this.state
    return s.status === 'phase1' || s.status === 'unverified' ? s.text : ''
  }

  private set(s: GenerationState) {
    this.state = s
    for (const l of this.listeners) l()
  }

  private report(result: GenerationResult) {
    this.onFinished?.(this.last!.req.kind, result)
  }

  private call(signal: AbortSignal): Promise<AsyncIterable<StreamEvent>> {
    const { req, key } = this.last!
    if (req.kind === 'answer') return this.port.answer(req.body, { idempotencyKey: key, signal })
    if (req.kind === 'draft') return this.port.draft(req.body, { idempotencyKey: key, signal })
    return this.port.regenerateSection(req.artefactId, req.ref, req.body, { signal })
  }

  private async open(prior: string, onProblem?: (p: ProblemError) => boolean): Promise<void> {
    const run = ++this.run
    const controller = new AbortController()
    this.controller = controller
    this.set({ status: 'connecting' })
    let events: AsyncIterable<StreamEvent>
    try {
      events = await this.call(controller.signal)
    } catch (error) {
      if (run !== this.run) return
      this.controller = null
      if (isProblemError(error)) {
        if (onProblem?.(error)) return
        this.set({ status: 'failed-before-start', problem: error })
      } else {
        this.set({ status: 'failed-before-start' })
      }
      this.report('failed')
      return
    }
    if (run !== this.run) return
    await this.read(events, run, prior)
  }

  private async read(events: AsyncIterable<StreamEvent>, run: number, prior: string) {
    let text = prior
    this.set({ status: 'blocking' })
    try {
      for await (const ev of events) {
        if (run !== this.run) return
        if (ev.kind === 'draft') {
          text += ev.frame.delta
          this.set({ status: 'phase1', text, citationRefs: ev.frame.citationRefs })
        } else if (ev.kind === 'verdict') {
          this.controller = null
          await this.finishWithVerdict(ev.frame, text, run)
          return
        } else {
          this.controller = null
          this.set({ status: 'unverified', text, reason: 'error', problem: ev.problem })
          this.report('error')
          return
        }
      }
      if (run !== this.run) return
      // Ended with neither verdict nor error (a stop or reset changes `run` first): a drop.
      this.controller = null
      this.set({ status: 'unverified', text, reason: 'dropped' })
      this.report('dropped')
    } catch {
      if (run !== this.run) return
      this.controller = null
      this.set({ status: 'unverified', text, reason: 'dropped' })
      this.report('dropped')
    }
  }

  private async finishWithVerdict(verdict: VerdictFrame, text: string, run: number) {
    if (verdict.refusal) {
      this.set({ status: 'refused', verdict })
      this.report('refused')
      return
    }
    if (!verdict.replay) {
      this.set({ status: 'verified', text, textState: 'ready', verdict })
      this.report('verified')
      return
    }
    // A replayed verdict carries no text, and the partial text from the dropped stream is not the verified
    // text: read the stored version (A-9), and until then offer nothing to insert.
    const req = this.last!.req
    // A-9 wants the SECTION version number, `sectionVersionNo`. The verdict's `versionNo` is the artefact's and
    // counts separately, so it is never used here (LLM-FE-Q8). Until R&G sends the field the read is skipped.
    // The ref is the tender section's for R-3 and A-6's own; an R-2 answer's is its synthetic section id, from A-4
    // (`answerRef`), when the owner can ask for it.
    const known = req.kind === 'draft' ? req.body.tenderSectionRef : req.kind === 'regenerate' ? req.ref : undefined
    const sectionNo = verdict.sectionVersionNo
    const artefactId = verdict.artefactId
    if (!this.content || sectionNo === undefined || (!known && !(req.kind === 'answer' && this.answerRef))) {
      this.set({ status: 'verified', text: '', textState: 'unavailable', verdict })
      this.report('verified')
      return
    }
    this.set({ status: 'verified', text: '', textState: 'loading', verdict })
    const controller = new AbortController()
    this.controller = controller
    try {
      const ref = known ?? (await this.answerRef!(artefactId, { signal: controller.signal }))
      const stored = ref ? await this.content.read(artefactId, ref, sectionNo, { signal: controller.signal }) : ''
      if (run !== this.run) return
      this.controller = null
      this.set(stored ? { status: 'verified', text: stored, textState: 'ready', verdict } : { status: 'verified', text: '', textState: 'unavailable', verdict })
    } catch {
      if (run !== this.run) return
      this.controller = null
      this.set({ status: 'verified', text: '', textState: 'unavailable', verdict })
    }
    this.report('verified')
  }

  private async replayWithBackoff(prior: string) {
    let waited = 0
    for (let attempt = 0; ; attempt += 1) {
      let wait = 0
      await this.open(prior, (p) => {
        if (!isInFlight(p)) return false
        const next = this.backoff[Math.min(attempt, this.backoff.length - 1)]!
        if (waited + next > this.maxWait) return false
        wait = next
        return true
      })
      if (!wait) return
      const run = this.run
      this.set({ status: 'unverified', text: prior, reason: 'dropped', waiting: true })
      await new Promise((r) => setTimeout(r, wait))
      if (run !== this.run) return
      waited += wait
    }
  }
}
