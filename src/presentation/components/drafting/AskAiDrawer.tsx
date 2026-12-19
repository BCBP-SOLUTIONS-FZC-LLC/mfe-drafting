import { formatNumber } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { NetworkError, type ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { GenerationRequest, GenerationState } from '../../../application/use-cases/generation'
import type { SectionEligibility } from '../../../domain/entities/drafting'
import { claimChunks } from '../../../domain/rules/citations'
import { buildImprovePrompt, hasNul } from '../../../domain/rules/improve'
import {
  MAX_PROMPT,
  MAX_QUESTION,
  type AiProvenance,
  type CollectionType,
  type FactResolution,
  type ReviewContext,
  type SectionTarget,
  type VerdictFrame,
} from '../../../domain/entities/generation'
import { APP_ID } from '../../../shared/constants/app'
import { useDismiss } from '../../../shared/hooks/useDismiss'
import { useFocusTrap } from '../../../shared/hooks/useFocusTrap'
import { describeProblem } from '../../features/problemMessages'
import { useGenerationSession } from '../../features/useGenerationSession'
import { CompletenessLine, EligibilityNotice, EvidenceBadge, QualityNotice, RefusalCard } from './Evidence'
import { ProblemNotice } from './ProblemNotice'
import { QuotaNotice } from './QuotaNotice'
import { SourcePanel } from './SourcePanel'
import { PrimaryButton, SecondaryButton } from './ui'

const SCOPES = ['tender', 'history', 'library'] as const
const COLLECTION: Record<(typeof SCOPES)[number], CollectionType> = { tender: 'tender', history: 'tenant', library: 'reference' }
/** `[c-07]` in verified text: a phase-1 marker. Split with a capture so the markers stay in the result. */
const MARKER = /(\[c-\d+\])/g

/** What the open source panel is for: a marker in the text, or a claim in the verified list. */
type OpenSource = { kind: 'marker'; marker: string } | { kind: 'claim'; ordinal: number }

export type InsertMode = 'insert' | 'replace'

export type DrawerAction = 'draft' | 'improve' | 'question' | 'regenerate'

type Props = {
  open: boolean
  canWrite?: boolean
  /** The Section the AI works on. Without it only "Answer a question" is offered. */
  target?: SectionTarget
  /** The entry selected when the drawer opens (the page's "Regenerate with instruction" opens on `regenerate`). */
  initialAction?: DrawerAction
  /** Tender's eligibility of the Section: NOT_GENERATABLE leaves only the question entry and no Insert. */
  eligibility?: SectionEligibility
  /** G4 drafting preference, shown read-only. */
  draftingPreference?: string
  /** A-6 `review_context`, sent with a regeneration when a reviewer opened the Section. */
  reviewContext?: ReviewContext
  onClose: () => void
  onInsert: (text: string, mode: InsertMode, provenance: AiProvenance, verdict: VerdictFrame) => void
  /** The stream's status, so the page can say "Generating…" or "Unverified draft". */
  onStatus?: (status: GenerationState['status']) => void
  /** A 409 TENDER_CLOSED before the first byte: the page turns read-only. */
  onTenderClosed?: () => void
  /** "Reload" after a 409 OPTIMISTIC_LOCK_CONFLICT. */
  onReload?: () => void
}

function FailedStart({
  problem,
  tenderId,
  onRetry,
  onReload,
}: {
  problem?: ProblemError
  tenderId?: string
  onRetry: () => void
  onReload?: () => void
}) {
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
  const error = problem ?? new NetworkError(false, '')
  const action = describeProblem(error).action
  return (
    <ProblemNotice error={error} tenderId={tenderId} onRetry={onRetry} onReload={onReload}>
      {/* A refusal that is not retryable by itself still lets the user send the request again (a new intent). */}
      {action !== 'retry' ? <SecondaryButton onClick={onRetry}>{t('askAi.tryAgain')}</SecondaryButton> : null}
    </ProblemNotice>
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

export function AskAiDrawer({
  open,
  canWrite = true,
  target,
  initialAction,
  eligibility,
  draftingPreference,
  reviewContext,
  onClose,
  onInsert,
  onStatus,
  onTenderClosed,
  onReload,
}: Props) {
  const t = useT(APP_ID)
  const { session, state } = useGenerationSession()
  const canRegenerate = Boolean(target?.artefactId && target.baseVersionId)
  const notGeneratable = eligibility === 'NOT_GENERATABLE'
  // Extract a table is not offered (LLM-FE-Q12). A Section that cannot be generated keeps only the question.
  const actions: DrawerAction[] =
    target && !notGeneratable
      ? ['draft', 'improve', 'question', ...(canRegenerate ? (['regenerate'] as const) : [])]
      : ['question']
  const [picked, setAction] = useState<DrawerAction>(initialAction ?? (target ? 'draft' : 'question'))
  const action = actions.includes(picked) ? picked : actions[0]!
  const [instruction, setInstruction] = useState(() => t('askAi.instructionDefault'))
  const [scope, setScope] = useState({ tender: true, history: true, library: true })
  const [acknowledged, setAcknowledged] = useState(false)
  const [conflictNote, setConflictNote] = useState<string | null>(null)
  const [flaggedIds, setFlaggedIds] = useState<readonly string[]>([])
  const [openSource, setOpenSource] = useState<OpenSource | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const close = useCallback(() => {
    session.reset()
    onClose()
  }, [session, onClose])
  useDismiss(open, close, { panelRef, trigger: '[data-ask-ai-trigger]' })
  useFocusTrap(open, panelRef)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && initialAction) setAction(initialAction)
    if (!open) {
      session.reset()
      setAcknowledged(false)
      setConflictNote(null)
      setFlaggedIds([])
      setOpenSource(null)
    }
  }

  const status = state.status
  const failedCode = state.status === 'failed-before-start' ? state.problem?.errorCode : undefined
  useEffect(() => {
    onStatus?.(status)
  }, [status, onStatus])
  useEffect(() => {
    if (failedCode === 'TENDER_CLOSED') onTenderClosed?.()
  }, [failedCode, onTenderClosed])

  if (!open) return null

  // "This tender's documents" is always on for a Section and absent without one; the others are the user's choice.
  const types: CollectionType[] = [
    ...(target ? (['tender'] as const) : []),
    ...(['history', 'library'] as const).filter((key) => scope[key]).map((key) => COLLECTION[key]),
  ]
  const trimmed = instruction.trim()
  const limit = action === 'question' ? MAX_QUESTION : MAX_PROMPT
  // Improve on a Section that holds AI text is a regeneration (A-6); without AI text it is a draft (R-3) that quotes the text.
  const viaRegenerate = action === 'regenerate' || (action === 'improve' && canRegenerate)
  const improve = action === 'improve' && !canRegenerate ? buildImprovePrompt(trimmed, target?.currentText ?? '') : null
  // A regeneration takes an optional instruction and no scope; everything else needs both.
  const problemWithForm = hasNul(instruction)
    ? t('workspace.nul')
    : !viaRegenerate && types.length === 0
      ? t('askAi.noScope')
      : action !== 'regenerate' && !trimmed
        ? t('askAi.needInstruction')
        : null

  function request(): GenerationRequest {
    const scopeBody = { ...(target ? { tenderId: target.tenderId } : {}), collectionTypes: types }
    if (action === 'question') {
      return { kind: 'answer', body: { question: trimmed, scope: scopeBody, requestedMode: 'assistance' } }
    }
    // Draft, improve and regenerate are offered only when the drawer has a Section target.
    const target_ = target!
    if (viaRegenerate) {
      return {
        kind: 'regenerate',
        artefactId: target_.artefactId!,
        ref: target_.tenderSectionRef,
        body: {
          baseVersionId: target_.baseVersionId!,
          ...(trimmed ? { instruction: trimmed } : {}),
          ...(reviewContext ? { reviewContext } : {}),
        },
      }
    }
    return {
      kind: 'draft',
      body: {
        tenderId: target_.tenderId,
        tenderSectionRef: target_.tenderSectionRef,
        sectionType: target_.sectionType,
        userPrompt: improve ? improve.prompt : trimmed,
        scope: { tenderId: target_.tenderId, collectionTypes: types },
        requestedMode: 'assistance',
      },
    }
  }

  function generate() {
    const req = request()
    setAcknowledged(false)
    setConflictNote(null)
    setFlaggedIds([])
    setOpenSource(null)
    void session.start(req)
  }

  async function resolve(resolution: FactResolution) {
    const out = await session.resolveFactConflict(resolution)
    if (out.ok) {
      setConflictNote(
        out.flaggedSectionIds.length > 0 ? t('askAi.factConflict.flagged', { n: out.flaggedSectionIds.length }) : null,
      )
      setFlaggedIds(out.flaggedSectionIds)
    } else {
      setFlaggedIds([])
      const code = out.problem?.errorCode
      setConflictNote(
        code === 'WORKFLOW_STATE_CONFLICT'
          ? t('workspace.conflict.resolved')
          : code === 'FACT_CONFLICT_NOT_FOUND'
            ? t('problem.FACT_CONFLICT_NOT_FOUND')
            : t('askAi.factConflict.failed'),
      )
    }
  }

  const text = 'text' in state ? state.text : ''
  const streaming = status === 'connecting' || status === 'blocking' || status === 'phase1'
  const announce = streaming
    ? t('askAi.status.streaming')
    : status === 'verified'
      ? t('askAi.status.verified')
      : status === 'unverified'
        ? t('askAi.status.unverified')
        : ''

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
        <CompletenessLine verdict={v.completeness.verdict} missedItems={v.completeness.missedItems} />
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
      <button
        type="button"
        className="fixed inset-0 z-40 cursor-default bg-black/30"
        aria-label={t('askAi.closeLabel')}
        onClick={close}
      />
      <aside
        ref={panelRef}
        className="fixed inset-y-0 end-0 z-50 flex w-[min(100%,24rem)] flex-col border-s border-cyan-200 bg-white shadow-xl dark:border-aura-border dark:bg-aura-surface"
        role="dialog"
        aria-modal="true"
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
          {status === 'idle' ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.action')}</p>
                {actions.map((item) => (
                  <label key={item} className="mb-1 flex items-center gap-2">
                    <input type="radio" name="ai-action" checked={action === item} onChange={() => setAction(item)} />
                    {t(`workspace.entry.${item}`)}
                  </label>
                ))}
                {draftingPreference ? (
                  /* ASSUMED: G4's value is a fixture until the IAM profile read is wired. */
                  <p className="m-0 mt-2 text-xs text-aura-muted">{t('workspace.preference', { value: draftingPreference })}</p>
                ) : null}
              </div>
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
              <p className="m-0 text-end text-xs text-aura-muted" data-testid="prompt-counter">
                {t('workspace.counter', { count: formatNumber(instruction.length), limit: formatNumber(limit) })}
              </p>
              {improve && target?.currentText?.trim() ? (
                <p className="m-0 text-xs text-aura-muted">{improve.quoted ? t('workspace.improve.quoted') : t('workspace.improve.notQuoted')}</p>
              ) : null}
              {!viaRegenerate ? (
                <div>
                  <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.scope')}</p>
                  {SCOPES.filter((key) => key !== 'tender' || target).map((key) => (
                    <label key={key} className="mb-1 flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={key === 'tender' ? true : scope[key]}
                        disabled={key === 'tender'}
                        onChange={(e) => setScope((v) => ({ ...v, [key]: e.target.checked }))}
                      />
                      {t(`workspace.scope.${key}`)}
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
                {status === 'phase1' ? t('askAi.generating') : t('workspace.retrieving')}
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
              <EvidenceBadge tier={state.verdict.evidenceTier} groundedness={state.verdict.groundedness} />
              {state.verdict.versionNo !== undefined ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.version', { n: state.verdict.versionNo })}</p>
              ) : state.verdict.sectionVersionNo !== undefined ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.sectionVersion', { n: state.verdict.sectionVersionNo })}</p>
              ) : null}
              <EligibilityNotice clamped={state.verdict.eligibility.clamped} clampReason={state.verdict.eligibility.clampReason} />
              <QualityNotice markers={state.verdict.degradationMarkers} />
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
              {flaggedIds.length > 0 ? (
                <ul className="m-0 ps-4 text-xs" aria-label={t('workspace.conflict.flaggedList')}>
                  {flaggedIds.map((id) => <li key={id}>{id}</li>)}
                </ul>
              ) : null}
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
                  const weak = state.verdict.evidenceTier === 'INSUFFICIENT' || state.verdict.evidenceTier === 'NOT_COMPUTED'
                  return (
                    <PrimaryButton
                      key={mode}
                      disabled={!canWrite || notGeneratable || state.textState !== 'ready' || !text || (weak && !acknowledged)}
                      onClick={() => {
                        onInsert(
                          text,
                          mode,
                          {
                            artefactId: state.verdict.artefactId,
                            ...(state.verdict.artefactVersionId ? { artefactVersionId: state.verdict.artefactVersionId } : {}),
                          },
                          state.verdict,
                        )
                        close()
                      }}
                    >
                      {mode === 'insert' ? t('askAi.insert') : t('askAi.insertReplace')}
                    </PrimaryButton>
                  )
                })}
                <SecondaryButton onClick={close}>{t('askAi.discard')}</SecondaryButton>
              </div>
            </div>
          ) : null}

          {state.status === 'refused' ? (
            <div className="space-y-3 text-sm">
              <RefusalCard
                foundAction={
                  state.verdict.retrievalSetId ? (
                    <Link
                      to={`/drafting/sources/${encodeURIComponent(state.verdict.retrievalSetId)}`}
                      className="rounded-lg border border-aura-border px-3.5 py-2 text-sm font-medium text-aura-primary no-underline"
                    >
                      {t('workspace.seeFound')}
                    </Link>
                  ) : undefined
                }
              >
                <PrimaryButton onClick={() => session.reset()}>{t('askAi.rephrase')}</PrimaryButton>
                <SecondaryButton onClick={() => void session.retry()}>{t('askAi.tryAgain')}</SecondaryButton>
              </RefusalCard>
              <p className="m-0 text-aura-muted">{t('askAi.refusedReason', { reason: state.verdict.refusal?.reason ?? '' })}</p>
              {state.verdict.retrievalSetId ? (
                <p className="m-0 text-xs text-aura-muted">{t('askAi.retrievalSet', { id: state.verdict.retrievalSetId })}</p>
              ) : null}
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
            <FailedStart problem={state.problem} tenderId={target?.tenderId} onRetry={() => void session.retry()} onReload={onReload} />
          ) : null}
        </div>
      </aside>
    </>
  )
}
