import { useCallback, useEffect, useState } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { GenerationRequest } from '../../../application/use-cases/generation'
import {
  MAX_PROMPT,
  MAX_QUESTION,
  type AiProvenance,
  type CollectionType,
  type FactResolution,
  type SectionTarget,
  type VerdictCitation,
  type VerdictFrame,
} from '../../../domain/entities/generation'
import { passagePrompt, type PassageAction, type PassageSelection } from '../../../domain/rules/passage'
import { APP_ID } from '../../../shared/constants/app'
import { useGenerationSession } from '../../features/useGenerationSession'
import { QuotaNotice } from './QuotaNotice'
import { SourcePanel } from './SourcePanel'
import { EvidenceTierBadge, PrimaryButton, SecondaryButton } from './ui'

const SCOPES = ['tender', 'history', 'library'] as const
const COLLECTION: Record<(typeof SCOPES)[number], CollectionType> = { tender: 'tender', history: 'tenant', library: 'reference' }
/** `[c-07]` in verified text: a phase-1 marker. Split with a capture so the markers stay in the result. */
const MARKER = /(\[c-\d+\])/g

/** What the open source panel is for: a marker in the text, or a claim in the verified list. */
type OpenSource = { kind: 'marker'; marker: string } | { kind: 'claim'; ordinal: number }

const KNOWN_FAILURES = [
  'GENERATION_NOT_PERMITTED',
  'IDEMPOTENCY_KEY_CONFLICT',
  'USER_INPUT_OVER_BUDGET',
  'TENDER_CLOSED',
  'OPTIMISTIC_LOCK_CONFLICT',
]

export type InsertMode = 'insert' | 'replace'

/** Verified AI text on offer, so the document can show it with Accept and Reject. */
export type Suggestion = {
  text: string
  /** False until the author confirms weak evidence, and without write access. */
  canAccept: boolean
  accept: () => void
  reject: () => void
}

type Props = {
  open: boolean
  canWrite?: boolean
  /** The Section the AI works on. Without it only "Ask Question" is offered. */
  target?: SectionTarget
  /** Set when opened from the editor's selection menu: the AI then works on this passage only. */
  passage?: { action: PassageAction; selection: PassageSelection }
  onClose: () => void
  onInsert: (text: string, mode: InsertMode, provenance: AiProvenance) => void
  onSuggestion?: (suggestion: Suggestion | null) => void
}

function listOf(value: unknown): string {
  return Array.isArray(value) ? value.join(', ') : ''
}

function FailedStart({ problem, onRetry }: { problem?: ProblemError; onRetry: () => void }) {
  const t = useT(APP_ID)
  const code = problem?.errorCode
  if (code === 'QUOTA_EXHAUSTED') {
    return (
      <div className="space-y-3 text-sm">
        <p className="m-0 font-semibold text-amber-800 dark:text-aura-accent-amber">{t('askAi.quota')}</p>
        <p className="m-0 text-aura-muted">{t('askAi.paused')}</p>
        <QuotaNotice />
      </div>
    )
  }
  const message = !problem
    ? t('askAi.failed.noResponse')
    : code === 'REQUIRED_INPUT_MISSING'
      ? t('askAi.failed.REQUIRED_INPUT_MISSING', { roles: listOf(problem.extensions.missingRoles) || '—' })
      : code && KNOWN_FAILURES.includes(code)
        ? t(`askAi.failed.${code}`)
        : problem.title
  return (
    <div className="space-y-3 text-sm" role="alert">
      <p className="m-0 font-semibold text-red-700">{t('askAi.failed')}</p>
      <p className="m-0 text-aura-muted">{message}</p>
      <SecondaryButton onClick={onRetry}>{t('askAi.tryAgain')}</SecondaryButton>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between">
      <dt className="text-aura-muted">{label}</dt>
      <dd className="m-0 font-semibold">{value}</dd>
    </div>
  )
}

export function AskAiDrawer({ open, canWrite = true, target, passage, onClose, onInsert, onSuggestion }: Props) {
  const t = useT(APP_ID)
  const { session, state } = useGenerationSession()
  const canRegenerate = Boolean(!passage && target?.artefactId && target.baseVersionId)
  const actions = [...(target ? (['draft', 'improve'] as const) : []), 'question' as const, ...(canRegenerate ? (['regenerate'] as const) : [])]
  const [action, setAction] = useState<'draft' | 'improve' | 'question' | 'regenerate'>(
    passage?.action === 'ask' || !target ? 'question' : 'draft',
  )
  const [instruction, setInstruction] = useState(() =>
    !passage ? t('askAi.instructionDefault') : passage.action === 'custom' ? '' : t(`selection.instruction.${passage.action}`),
  )
  const [scope, setScope] = useState({ tender: true, history: true, library: true })
  const [acknowledged, setAcknowledged] = useState(false)
  const [conflictNote, setConflictNote] = useState<string | null>(null)
  const [openSource, setOpenSource] = useState<OpenSource | null>(null)
  const [asked, setAsked] = useState('')
  const close = useCallback(() => {
    session.reset()
    onClose()
  }, [session, onClose])
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      session.reset()
      setAcknowledged(false)
      setConflictNote(null)
      setOpenSource(null)
    }
  }

  const offered = open && state.status === 'verified' && state.textState === 'ready' && state.text ? state.text : ''
  const weakEvidence =
    state.status === 'verified' &&
    (state.verdict.evidenceTier === 'INSUFFICIENT' || state.verdict.evidenceTier === 'NOT_COMPUTED')
  const canAccept = canWrite && (!weakEvidence || acknowledged)

  function apply(mode: InsertMode) {
    if (state.status !== 'verified') return
    onInsert(offered, mode, {
      artefactId: state.verdict.artefactId,
      ...(state.verdict.artefactVersionId ? { artefactVersionId: state.verdict.artefactVersionId } : {}),
    })
    close()
  }

  useEffect(() => {
    if (!offered) return
    // An answer about a passage is added below it; only a rewrite takes its place.
    const mode: InsertMode = passage && passage.action !== 'ask' ? 'replace' : 'insert'
    onSuggestion?.({ text: offered, canAccept, accept: () => apply(mode), reject: close })
    return () => onSuggestion?.(null)
    // apply and close are rebuilt each render; the offer changes only with these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offered, canAccept])

  if (!open) return null

  const types = SCOPES.filter((key) => scope[key]).map((key) => COLLECTION[key])
  const trimmed = instruction.trim()
  const routeLimit = action === 'question' ? MAX_QUESTION : MAX_PROMPT
  const prompt = passage ? passagePrompt(passage.action, trimmed, passage.selection.text) : trimmed
  // What is left for the instruction once the selected passage is in the request.
  const limit = routeLimit - (prompt.length - trimmed.length)
  // Regenerate takes an optional instruction and no scope; everything else needs both.
  const problemWithForm =
    action !== 'regenerate' && types.length === 0
      ? t('askAi.noScope')
      : action !== 'regenerate' && !trimmed
        ? t('askAi.needInstruction')
        : prompt.length > routeLimit
          ? t('selection.tooLong')
          : null

  function request(): GenerationRequest {
    const scopeBody = { ...(target && scope.tender ? { tenderId: target.tenderId } : {}), collectionTypes: types }
    if (action === 'question') {
      return { kind: 'answer', body: { question: prompt, scope: scopeBody, requestedMode: 'assistance' } }
    }
    // Draft, improve and regenerate are offered only when the drawer has a Section target.
    const target_ = target!
    if (action === 'regenerate') {
      return {
        kind: 'regenerate',
        artefactId: target_.artefactId!,
        ref: target_.tenderSectionRef,
        body: { baseVersionId: target_.baseVersionId!, ...(trimmed ? { instruction: trimmed } : {}) },
      }
    }
    return {
      kind: 'draft',
      body: {
        tenderId: target_.tenderId,
        tenderSectionRef: target_.tenderSectionRef,
        sectionType: target_.sectionType,
        userPrompt: prompt,
        scope: { tenderId: target_.tenderId, collectionTypes: types },
        requestedMode: 'assistance',
      },
    }
  }

  function generate() {
    const req = request()
    setAcknowledged(false)
    setConflictNote(null)
    setOpenSource(null)
    setAsked(trimmed)
    void session.start(req)
  }

  async function resolve(resolution: FactResolution) {
    const out = await session.resolveFactConflict(resolution)
    if (out.ok) {
      setConflictNote(
        out.flaggedSectionIds.length > 0 ? t('askAi.factConflict.flagged', { n: out.flaggedSectionIds.length }) : null,
      )
    } else {
      setConflictNote(
        out.problem?.errorCode === 'WORKFLOW_STATE_CONFLICT'
          ? t('askAi.factConflict.WORKFLOW_STATE_CONFLICT')
          : t('askAi.factConflict.failed'),
      )
    }
  }

  const status = state.status
  const text = 'text' in state ? state.text : ''
  const streaming = status === 'connecting' || status === 'blocking' || status === 'phase1'
  const announce = streaming
    ? t('askAi.status.streaming')
    : status === 'verified'
      ? t('askAi.status.verified')
      : status === 'unverified'
        ? t('askAi.status.unverified')
        : ''

  /** An unsupported or gap claim has no source; a miscited one opens the corrected chunks, if R&G named any. */
  function claimChunks(c: VerdictCitation): { ids: readonly string[]; corrected: boolean } {
    const corrected = c.outcome === 'miscited' && (c.correctedChunkIds?.length ?? 0) > 0
    const ids = c.outcome === 'unsupported' || c.outcome === 'gap' ? [] : corrected ? c.correctedChunkIds! : c.citedChunkIds
    return { ids, corrected }
  }

  /** Markers are buttons only after the verdict and only with R&G's map (GEN-1); otherwise they stay plain text. */
  function renderMarked(value: string, v: VerdictFrame) {
    if (!v.citationMap) return value
    return value.split(MARKER).map((part, i) =>
      /^\[c-\d+\]$/.test(part) ? (
        <button
          key={i}
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 align-super text-[11px] text-aura-primary underline"
          aria-label={t('sources.openMarker', { marker: part.slice(1, -1) })}
          onClick={() => setOpenSource({ kind: 'marker', marker: part.slice(1, -1) })}
        >
          {part}
        </button>
      ) : (
        part
      ),
    )
  }

  function openPanel(v: VerdictFrame) {
    if (!openSource) return null
    if (openSource.kind === 'marker') {
      const chunkId = v.citationMap?.[openSource.marker]
      return (
        <SourcePanel
          label={t('sources.markerLabel', { marker: openSource.marker })}
          setId={v.retrievalSetId}
          chunkIds={chunkId ? [chunkId] : []}
          onClose={() => setOpenSource(null)}
        />
      )
    }
    const claim = v.citations.find((c) => c.claimOrdinal === openSource.ordinal)
    const found = claim ? claimChunks(claim) : undefined
    return (
      <SourcePanel
        label={t('sources.claimLabel', { n: openSource.ordinal })}
        setId={v.retrievalSetId}
        chunkIds={found?.ids ?? []}
        corrected={found?.corrected}
        onClose={() => setOpenSource(null)}
      />
    )
  }

  function renderVerdict(v: VerdictFrame) {
    return (
      <>
        <dl className="m-0 grid gap-2">
          <Row label={t('askAi.supported')} value={v.groundedness.supported} />
          <Row label={t('askAi.unsupportedClaims')} value={v.groundedness.unsupported} />
          <Row label={t('askAi.miscited')} value={v.groundedness.miscited} />
          <Row label={t('askAi.gaps')} value={v.groundedness.gaps} />
        </dl>
        <p className="m-0 text-xs text-aura-muted">{t('askAi.completenessVerdict', { verdict: v.completeness.verdict })}</p>
        {v.completeness.missedItems.length > 0 ? (
          <div>
            <p className="m-0 mb-1 text-xs font-semibold uppercase text-aura-muted">{t('askAi.missedItems')}</p>
            <ul className="m-0 ps-4">
              {v.completeness.missedItems.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        ) : null}
        {v.citations.length > 0 ? (
          <div>
            <p className="m-0 mb-1 text-xs font-semibold uppercase text-aura-muted">{t('askAi.citations')}</p>
            <ul className="m-0 ps-4">
              {v.citations.map((c) => (
                <li key={c.claimOrdinal} className={c.outcome === 'unsupported' ? 'font-semibold text-red-700' : ''}>
                  {t(`askAi.claim.${c.outcome}`, { n: c.claimOrdinal })}
                  {c.outcome === 'gap' ? <span className="ms-2 text-xs text-aura-muted">{t('sources.gapNotFound')}</span> : null}
                  {v.retrievalSetId && claimChunks(c).ids.length > 0 ? (
                    <button
                      type="button"
                      className="ms-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-aura-primary underline"
                      onClick={() => setOpenSource({ kind: 'claim', ordinal: c.claimOrdinal })}
                    >
                      {t('sources.viewSources')}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </>
    )
  }

  return (
    <>
      <aside
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-aura-border bg-white shadow-dash dark:bg-aura-surface"
        aria-labelledby="ask-ai-title"
      >
        <div className="flex items-center justify-between border-b border-cyan-100 px-4 py-3">
          <h2 id="ask-ai-title" className="m-0 text-base font-semibold text-cyan-800">
            {t('askAi.title')}
          </h2>
          <SecondaryButton onClick={close}>{t('common.close')}</SecondaryButton>
        </div>

        {/* Announces each phase to a screen reader once, instead of every streamed word. */}
        <p className="sr-only" role="status" aria-live="polite">{announce}</p>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {status !== 'idle' && asked ? (
            <p className="m-0 mb-3 ms-8 whitespace-pre-wrap rounded-lg border border-aura-border bg-aura-primary-soft px-3 py-2 text-sm">
              {asked}
            </p>
          ) : null}

          {status === 'idle' ? (
            <div className="space-y-4 text-sm">
              {passage ? (
                <div>
                  <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('selection.selected')}</p>
                  <blockquote className="m-0 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-md border-s-4 border-aura-border bg-aura-primary-soft px-3 py-2">
                    {passage.selection.text}
                  </blockquote>
                </div>
              ) : (
                <div>
                  <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.action')}</p>
                  {actions.map((item) => (
                    <label key={item} className="mb-1 flex items-center gap-2">
                      <input type="radio" name="ai-action" checked={action === item} onChange={() => setAction(item)} />
                      {t(`askAi.${item}`)}
                    </label>
                  ))}
                </div>
              )}
              <label className="block text-xs font-semibold uppercase text-aura-muted">
                {t('askAi.instruction')}
                <textarea
                  value={instruction}
                  maxLength={limit}
                  onChange={(e) => setInstruction(e.target.value)}
                  className="mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm normal-case"
                  rows={3}
                />
              </label>
              {action !== 'regenerate' ? (
                <div>
                  <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.scope')}</p>
                  {SCOPES.map((key) => (
                    <label key={key} className="mb-1 flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={scope[key]}
                        onChange={(e) => setScope((v) => ({ ...v, [key]: e.target.checked }))}
                      />
                      {t(`askAi.scope.${key}`)}
                    </label>
                  ))}
                </div>
              ) : null}
              {problemWithForm ? <p className="m-0 text-xs text-aura-muted">{problemWithForm}</p> : null}
              <PrimaryButton disabled={!canWrite || Boolean(problemWithForm) || session.active} onClick={generate}>
                {t('askAi.generate')}
              </PrimaryButton>
            </div>
          ) : null}

          {streaming ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-medium text-cyan-700">
                {status === 'connecting' ? t('askAi.connecting') : t('askAi.generating')}
              </p>
              {status === 'phase1' ? (
                <>
                  <p className="m-0 whitespace-pre-wrap leading-6" aria-busy="true">{state.text}</p>
                  {/* Provisional markers stay inert until the verdict. */}
                  {state.citationRefs.length > 0 ? (
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-[12px] text-indigo-900 dark:border-aura-border dark:bg-aura-primary-soft dark:text-aura-text">
                      {t('askAi.citation')} {state.citationRefs.join(' ')}
                    </div>
                  ) : null}
                </>
              ) : null}
              <p className="m-0 text-xs text-aura-muted">{t('askAi.verifying')}</p>
              <SecondaryButton onClick={() => session.stop()} title={t('askAi.stopHint')}>
                {t('askAi.stop')}
              </SecondaryButton>
            </div>
          ) : null}

          {state.status === 'verified' ? (
            <div className="space-y-3 text-sm">
              {/* Badge first, then text (LLM-UX-1). */}
              <EvidenceTierBadge tier={state.verdict.evidenceTier} />
              {state.verdict.versionNo !== undefined ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.version', { n: state.verdict.versionNo })}</p>
              ) : state.verdict.sectionVersionNo !== undefined ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.sectionVersion', { n: state.verdict.sectionVersionNo })}</p>
              ) : null}
              {state.verdict.eligibility.clamped ? <p className="m-0 text-xs text-aura-muted">{t('askAi.clamped')}</p> : null}
              {state.verdict.degradationMarkers.map((m) => (
                <p key={`${m.stage}-${m.reason}`} className="m-0 text-xs text-amber-800">
                  {t('askAi.degraded', { stage: m.stage, fallback: m.appliedFallback })}
                </p>
              ))}
              {state.verdict.disclaimerRef ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.disclaimer', { ref: state.verdict.disclaimerRef })}</p>
              ) : null}
              {state.verdict.factConflict ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:bg-aura-accent-amber-soft" role="group" aria-label={t('askAi.factConflict.dismiss')}>
                  <p className="m-0 mb-2">
                    {t('askAi.factConflict.body', {
                      instruction: state.verdict.factConflict.instructionValue,
                      key: state.verdict.factConflict.factKey,
                      established: state.verdict.factConflict.establishedValue,
                    })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {state.verdict.factConflict.choices.map((c) => (
                      <SecondaryButton key={c} onClick={() => void resolve(c)}>
                        {t(`askAi.factConflict.${c}`)}
                      </SecondaryButton>
                    ))}
                  </div>
                </div>
              ) : null}
              {conflictNote ? <p className="m-0 text-xs" role="status">{conflictNote}</p> : null}
              {state.textState === 'loading' ? <p className="m-0 text-aura-muted">{t('askAi.textLoading')}</p> : null}
              {state.textState === 'unavailable' ? <p className="m-0 text-aura-muted">{t('askAi.textUnavailable')}</p> : null}
              {text ? <p className="m-0 whitespace-pre-wrap leading-6">{renderMarked(text, state.verdict)}</p> : null}
              {openPanel(state.verdict)}
              {renderVerdict(state.verdict)}
              {state.verdict.retrievalSetId ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.retrievalSet', { id: state.verdict.retrievalSetId })}</p>
              ) : null}
              {state.verdict.evidenceTier === 'INSUFFICIENT' || state.verdict.evidenceTier === 'NOT_COMPUTED' ? (
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} />
                  {t('askAi.acknowledge')}
                </label>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-2">
                {/* Insert and Replace only after a verdict (LLM-UX-4), only with the verified text in hand, and only
                    after the user accepts weak evidence. Both write an unapproved version carrying the provenance. */}
                {(['insert', 'replace'] as const).map((mode) => {
                  return (
                    <PrimaryButton
                      key={mode}
                      disabled={!offered || !canAccept}
                      onClick={() => apply(mode)}
                    >
                      {passage
                        ? t(mode === 'insert' ? 'selection.insertBelow' : 'selection.replace')
                        : t(mode === 'insert' ? 'askAi.insert' : 'askAi.insertReplace')}
                    </PrimaryButton>
                  )
                })}
                <SecondaryButton onClick={close}>{t('askAi.discard')}</SecondaryButton>
              </div>
            </div>
          ) : null}

          {state.status === 'refused' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-semibold">{t('askAi.refused')}</p>
              <p className="m-0 text-aura-muted">{t('askAi.refusedReason', { reason: state.verdict.refusal?.reason ?? '' })}</p>
              {state.verdict.retrievalSetId ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.retrievalSet', { id: state.verdict.retrievalSetId })}</p>
              ) : null}
              <div className="flex gap-2">
                <PrimaryButton onClick={() => session.reset()}>{t('askAi.rephrase')}</PrimaryButton>
                <SecondaryButton onClick={() => void session.retry()}>{t('askAi.tryAgain')}</SecondaryButton>
              </div>
            </div>
          ) : null}

          {state.status === 'unverified' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-semibold text-amber-800">
                {state.reason === 'stopped' ? t('askAi.stopped') : t('askAi.unverifiedDraft')}
              </p>
              {state.text ? <p className="m-0 whitespace-pre-wrap leading-6">{state.text}</p> : null}
              {state.reason === 'dropped' ? (
                <p className="m-0 text-aura-muted">{state.waiting ? t('askAi.waiting') : t('askAi.dropped')}</p>
              ) : null}
              {state.reason === 'error' ? (
                <p className="m-0 text-aura-muted" role="alert">{t('askAi.errorFrame')}</p>
              ) : null}
              {state.reason === 'dropped' && !state.waiting ? (
                <PrimaryButton onClick={() => void session.replay()}>{t('askAi.checkResult')}</PrimaryButton>
              ) : null}
              {state.reason !== 'dropped' ? (
                <SecondaryButton onClick={() => void session.retry()}>{t('askAi.tryAgain')}</SecondaryButton>
              ) : null}
            </div>
          ) : null}

          {state.status === 'failed-before-start' ? (
            <FailedStart problem={state.problem} onRetry={() => void session.retry()} />
          ) : null}
        </div>
      </aside>
    </>
  )
}
