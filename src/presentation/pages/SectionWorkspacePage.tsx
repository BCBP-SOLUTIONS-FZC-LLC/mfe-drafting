import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import type { GenerationState } from '../../application/use-cases/generation'
import type { SectionMode } from '../../domain/entities/drafting'
import type { VerdictFrame } from '../../domain/entities/generation'
import { claimChunks } from '../../domain/rules/citations'
import { COMPLETENESS_KEYS } from '../../domain/rules/evidence'
import { buildReviewContext } from '../../domain/rules/improve'
import { AskAiDrawer, type DrawerAction } from '../components/drafting/AskAiDrawer'
import { DraftingDialog } from '../components/drafting/DraftingDialog'
import { CompletenessLine, EligibilityNotice, EvidenceBadge, QualityNotice } from '../components/drafting/Evidence'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { ProblemNotice } from '../components/drafting/ProblemNotice'
import { SourcePanel } from '../components/drafting/SourcePanel'
import { AccentButton, DangerButton, InfoButton, MessageBanner, PageHeader, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { useDependencies } from '../dependencies'
import { useDraftingInfo, useSectionByRef } from '../features/useDraftingData'
import { useDraftingAccess } from '../features/useDraftingAccess'
import { useNewerVersion } from '../features/useNewerVersion'
import { evidenceFromVerdict, useStoredEvidence } from '../features/useStoredEvidence'
import { versionsPath } from '../features/versionsPath'

const REVIEW_OPTIONS = ['approve', 'return', 'accept'] as const

/** The pre-C9 link shape `sections/:sectionId` (home page, notifications): sent on to Tender's identifiers. */
export function SectionRedirect() {
  const t = useT(APP_ID)
  const { useCases } = useDependencies()
  const { sectionId = '' } = useParams()
  const [params] = useSearchParams()
  const section = useCases.getSection.current(sectionId)
  if (!section) return <NotFound>{t('section.notFound')}</NotFound>
  const query = params.toString()
  const path = `/drafting/tenders/${encodeURIComponent(section.tenderId)}/sections/${encodeURIComponent(section.tenderSectionRef)}`
  return <Navigate replace to={query ? `${path}?${query}` : path} />
}

export default function SectionWorkspacePage() {
  useRouteTemplate('/t/:slug/drafting/tenders/:tenderId/sections/:sectionRef')
  const t = useT(APP_ID)
  const { canWrite: allowed } = useDraftingAccess()
  const { useCases, telemetry } = useDependencies()
  const { tenderId = '', sectionRef = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const mode = (params.get('mode') === 'review' ? 'review' : 'draft') as SectionMode
  const loaded = useSectionByRef(tenderId, sectionRef)
  const section = loaded.data
  const info = useDraftingInfo()
  const [message, setMessage] = useState<string | null>(null)
  const [askAiOpen, setAskAiOpen] = useState(false)
  const [drawerAction, setDrawerAction] = useState<DrawerAction | undefined>()
  const [conflictOpen, setConflictOpen] = useState(false)
  const [reviewDecision, setReviewDecision] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [sourceQuery, setSourceQuery] = useState('')
  const [streamStatus, setStreamStatus] = useState<GenerationState['status']>('idle')
  const [closed, setClosed] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [fresh, setFresh] = useState<VerdictFrame | null>(null)
  const [openClaim, setOpenClaim] = useState<number | null>(null)
  const provenance = section?.aiProvenance
  const stored = useStoredEvidence(provenance, sectionRef, refresh)
  const newer = useNewerVersion(provenance?.artefactId, provenance?.artefactVersionId, sectionRef)
  const onStatus = useCallback((status: GenerationState['status']) => setStreamStatus(status), [])
  const onTenderClosed = useCallback(() => setClosed(true), [])

  // `?version=` selects the Tender version shown, once per change of the parameter.
  const versionParam = Number(params.get('version'))
  const sectionId = section?.id
  const latest = section?.latestVersion
  useEffect(() => {
    if (sectionId && latest && Number.isInteger(versionParam) && versionParam >= 1 && versionParam <= latest) {
      useCases.changeSection.viewVersion(sectionId, versionParam)
    }
  }, [useCases, sectionId, latest, versionParam])

  if (section === null) return <NotFound>{t('section.notFound')}</NotFound>
  if (!section) return <LoadState failed={loaded.failed} retry={loaded.retry} />

  const archived = closed || Boolean(section.tenderClosed)
  const canWrite = allowed && !archived
  const generating = streamStatus === 'connecting' || streamStatus === 'blocking' || streamStatus === 'phase1'
  const canRegenerate = Boolean(provenance?.artefactId && provenance.artefactVersionId)
  const eligibility = section.eligibility ?? 'GENERATABLE'
  // The fresh verdict of an insert covers the gap until A-3 answers; the stored read wins once it has.
  const freshHere =
    fresh && provenance && fresh.artefactId === provenance.artefactId && fresh.artefactVersionId === provenance.artefactVersionId
      ? evidenceFromVerdict(fresh)
      : undefined
  const shown = stored.status === 'ready' || !freshHere ? stored : freshHere
  const missed = shown.missedItems.length
  const unsupportedClaims = shown.claims.filter((c) => c.outcome === 'unsupported')
  const gapClaims = shown.claims.filter((c) => c.outcome === 'gap')
  const reload = () => {
    setRefresh((n) => n + 1)
    newer.dismiss()
    setAskAiOpen(false)
    loaded.retry()
  }
  const openDrawer = (action?: DrawerAction) => {
    setDrawerAction(action)
    setAskAiOpen(true)
  }
  const jumpTo = (ordinal: number) => {
    const el = document.getElementById(`claim-${ordinal}`)
    el?.scrollIntoView?.({ block: 'center' })
    el?.focus()
  }
  const modeLink = (value: SectionMode) => {
    const next = new URLSearchParams(params)
    next.set('mode', value)
    return `?${next.toString()}`
  }

  const query = sourceQuery.trim().toLowerCase()
  const sources = section.sources.filter((source) => {
    if (!query) return true
    return `${source.name} ${source.quote} ${source.whySelected}`.toLowerCase().includes(query)
  })
  const openClaims = section.unsupportedClaims.filter((claim) => !claim.disposition || claim.disposition === 'open')
  const gaps = section.gaps.filter((gap) => gap.disposition !== 'ignored')
  const openComments = section.comments.filter((comment) => comment.status === 'open')
  const versions = [...new Set([section.version, section.latestVersion])]
  const openClaimView = openClaim === null ? undefined : shown.claims.find((c) => c.claimOrdinal === openClaim)

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('app.title')}
        section={t('nav.section')}
        subtitle={`${section.deliverableName} · ${section.sectionName}`}
        actions={
          <Link to="/drafting" className="text-sm text-aura-primary no-underline">
            {t('common.back')}
          </Link>
        }
      />

      <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          {/* The badge comes first (LLM-UX-1): the tier of the artefact version shown, "Not graded" for human text. */}
          <EvidenceBadge tier={shown.tier} groundedness={shown.groundedness} />
          {stored.status === 'loading' && !freshHere ? <span className="text-xs text-aura-muted">{t('workspace.evidenceLoading')}</span> : null}
          {provenance && !section.aiEdited ? (
            <span className="rounded-full border border-aura-border bg-aura-primary-soft px-2.5 py-1 text-xs font-medium text-aura-primary">
              {t('workspace.draftedByAi')}
            </span>
          ) : null}
          {shown.completeness ? (
            missed > 0 ? (
              <a href="#workspace-missed" className="text-sm text-aura-primary">
                {t(missed === 1 ? 'workspace.missed.one' : 'workspace.missed.other', { count: missed })}
              </a>
            ) : (
              <span className="text-sm text-aura-muted">{t(COMPLETENESS_KEYS[shown.completeness])}</span>
            )
          ) : null}
          <label className="text-sm text-aura-muted">
            {t('section.version')}{' '}
            <select
              aria-label={t('section.version')}
              className="ms-1 rounded-md border border-aura-border px-2 py-1 text-sm text-aura-text"
              value={section.viewingVersion}
              onChange={(event) => {
                useCases.changeSection.viewVersion(section.id, Number(event.target.value))
                const next = new URLSearchParams(params)
                next.set('version', event.target.value)
                setParams(next, { replace: true })
              }}
            >
              {versions.map((version) => (
                <option key={version} value={version}>
                  v{version}
                </option>
              ))}
            </select>
          </label>
          <span className="text-sm text-aura-muted">{t('section.showing', { version: section.viewingVersion })}</span>
          <span className="text-sm text-aura-muted">{t('section.sla', { days: section.slaDays })}</span>
          <span className="text-sm text-aura-muted">{t('section.role', { role: section.role })}</span>
          <span className="text-sm font-medium text-aura-text">
            {t('section.facts', { complete: section.requiredFactsComplete, total: section.requiredFactsTotal })}
          </span>
          <Link to={versionsPath(section.tenderId, section.tenderSectionRef)} className="text-sm text-aura-primary no-underline">
            {t('workspace.versionsLink')}
          </Link>
          <div className="ms-auto flex gap-2">
            <Link to={modeLink('draft')} className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === 'draft' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'}`}>
              {t('common.draft')}
            </Link>
            <Link to={modeLink('review')} className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === 'review' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'}`}>
              {t('common.review')}
            </Link>
          </div>
        </div>
      </div>

      {allowed ? null : <MessageBanner tone="warning">{t('permission.denied')}</MessageBanner>}
      {archived ? <MessageBanner tone="warning">{t('workspace.archived')}</MessageBanner> : null}
      {provenance && stored.flagged ? <MessageBanner tone="warning">{t('workspace.flagged')}</MessageBanner> : null}
      {newer.newer ? (
        <MessageBanner tone="info">
          <span className="flex flex-wrap items-center gap-3">
            {t('workspace.newer')}
            <SecondaryButton onClick={reload}>{t('problem.reload')}</SecondaryButton>
          </span>
        </MessageBanner>
      ) : null}
      {generating ? <p className="m-0 text-sm font-medium text-cyan-700" role="status">{t('workspace.generating')}</p> : null}
      {streamStatus === 'unverified' ? <p className="m-0 text-sm font-medium text-amber-800" role="status">{t('askAi.unverifiedDraft')}</p> : null}
      {stored.status === 'failed' ? <ProblemNotice error={stored.error} tenderId={section.tenderId} onRetry={reload} /> : null}
      {eligibility === 'PARTIALLY_GENERATABLE' ? (
        <EligibilityNotice clamped clampReason={section.eligibilityReason} />
      ) : null}
      {message ? <MessageBanner tone="info">{message}</MessageBanner> : null}

      {mode === 'review' ? (
        <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <p className="m-0">{t('section.completeness', { value: section.completeness })}</p>
            <p className="m-0">{t('section.unsupported', { count: section.unsupportedCount })}</p>
            <p className="m-0">{t('section.gaps', { count: section.openGaps })}</p>
          </div>
          {section.reviewStatus === 'decided' && section.reviewDecision ? (
            <p className="mt-3 m-0 text-sm">{t('section.decisionRecorded', { decision: section.reviewDecision })}</p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_360px]">
        <aside aria-label={t('workspace.citations')} className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-3">
          {shown.claims.length > 0 || missed > 0 ? (
            <section className="mb-4 space-y-3" aria-label={t('workspace.citations')}>
              <h2 className="m-0 text-sm font-semibold">{t('workspace.citations')}</h2>
              <QualityNotice markers={shown.markers} />
              <ul className="m-0 list-none space-y-2 p-0 text-sm">
                {shown.claims.map((c) => (
                  <li key={c.claimOrdinal} className={c.outcome === 'unsupported' ? 'font-semibold text-red-700' : ''}>
                    {t(`askAi.claim.${c.outcome}`, { n: c.claimOrdinal })}
                    {c.outcome === 'unsupported' ? (
                      <button
                        type="button"
                        className="ms-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-aura-primary underline"
                        aria-label={t('workspace.jumpLabel', { n: c.claimOrdinal })}
                        onClick={() => jumpTo(c.claimOrdinal)}
                      >
                        {t('workspace.jump')}
                      </button>
                    ) : null}
                    {shown.retrievalSetId && claimChunks(c).ids.length > 0 ? (
                      <button
                        type="button"
                        className="ms-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-aura-primary underline"
                        onClick={() => setOpenClaim(c.claimOrdinal)}
                      >
                        {t('sources.viewSources')}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {openClaimView ? (
                <SourcePanel
                  label={t('sources.claimLabel', { n: openClaimView.claimOrdinal })}
                  setId={shown.retrievalSetId}
                  chunkIds={claimChunks(openClaimView).ids}
                  corrected={claimChunks(openClaimView).corrected}
                  onClose={() => setOpenClaim(null)}
                />
              ) : null}
              <div id="workspace-missed">{shown.completeness ? <CompletenessLine verdict={shown.completeness} missedItems={shown.missedItems} /> : null}</div>
            </section>
          ) : null}
          <h2 className="m-0 text-sm font-semibold">{t('section.sources')}</h2>
          <input
            type="search"
            value={sourceQuery}
            onChange={(event) => setSourceQuery(event.target.value)}
            placeholder={t('section.searchSource')}
            className="mt-3 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
            aria-label={t('section.searchSource')}
          />
          <ul className="mt-3 m-0 list-none space-y-3 p-0">
            {sources.map((source) => (
              <li key={source.id} className="rounded-lg border border-aura-border p-3">
                <p className="m-0 text-sm font-medium">{source.name}</p>
                <p className="mt-1 text-xs text-aura-muted">{t('common.page', { page: source.page })}</p>
                <p className="mt-1 text-xs text-aura-muted">{t('section.sourceRank', { rank: source.rank })}</p>
                <p className="mt-2 rounded bg-indigo-50 px-2 py-1 font-mono text-[12px] text-indigo-900 dark:bg-aura-primary-soft dark:text-aura-text">{source.quote}</p>
                <p className="mt-2 text-xs text-aura-muted">{t('section.whySelected', { reason: source.whySelected })}</p>
              </li>
            ))}
          </ul>
        </aside>

        <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-4">
          <article className="flex flex-col gap-6 text-sm leading-6 text-aura-text" style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}>
            <h3 className="m-0 text-xl font-semibold">{section.heading}</h3>
            {section.paragraphs.map((paragraph, index) => (
              <p key={paragraph} className="m-0">
                {paragraph}{' '}
                {index === 0 && section.sources.length > 0 ? (
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-800 dark:bg-aura-primary-soft dark:text-aura-primary">[1]</span>
                ) : null}
              </p>
            ))}

            {openClaims.map((claim) => (
              <div key={claim.id} data-evidence-gap className="rounded-lg border border-aura-border bg-aura-primary-soft px-3 py-3 text-aura-text">
                <p className="m-0 font-medium">{claim.text}</p>
                <p className="mt-2 m-0 text-xs">{t('section.noEvidence')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <AccentButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.insertParagraph(section.id, t('section.citationParagraph', { claim: claim.text }))
                      telemetry.actionFinished('insert', 'success')
                      setMessage(t('section.citationAdded'))
                    }}
                  >
                    {t('section.addCitation')}
                  </AccentButton>
                  <DangerButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.removeClaim(section.id, claim.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.statementRemoved'))
                    }}
                  >
                    {t('section.removeStatement')}
                  </DangerButton>
                  <InfoButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.acceptClaim(section.id, claim.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.riskAccepted'))
                    }}
                  >
                    {t('section.acceptRisk')}
                  </InfoButton>
                </div>
              </div>
            ))}

            {/* Unsupported claims stay in the text, highlighted and labelled (LLM-UX-5); gap claims show as not found. */}
            {unsupportedClaims.map((c) => (
              <div
                key={`u-${c.claimOrdinal}`}
                id={`claim-${c.claimOrdinal}`}
                tabIndex={-1}
                data-evidence-gap
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-red-900 dark:bg-aura-primary-soft dark:text-aura-text"
              >
                {t('workspace.unsupportedHighlight', { n: c.claimOrdinal })}
              </div>
            ))}
            {gapClaims.map((c, i) => (
              <p key={`g-${c.claimOrdinal}`} data-evidence-gap className="m-0 rounded-lg border border-dashed border-aura-border px-3 py-2 text-aura-muted">
                {t('workspace.gapNotFound', { item: shown.missedItems[i] ?? t('workspace.claimN', { n: c.claimOrdinal }) })}
              </p>
            ))}

            {gaps.map((gap) => (
              <div key={gap.id} data-evidence-gap className="rounded-lg border border-dashed border-aura-border bg-aura-primary-soft px-3 py-3 text-aura-text">
                <p className="m-0 text-xs font-semibold uppercase tracking-wide">{t('section.missing')}</p>
                <p className="mt-1 m-0 font-medium">{gap.title}</p>
                <p className="mt-1 m-0 text-xs">{gap.requirement}</p>
                {gap.disposition === 'requested' ? <p className="mt-2 m-0 text-xs">{t('section.requested')}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <InfoButton
                    disabled={!canWrite || gap.disposition === 'requested'}
                    onClick={() => {
                      useCases.changeSection.requestGap(section.id, gap.id)
                      telemetry.actionFinished('submit', 'success')
                      setMessage(t('section.requested'))
                    }}
                  >
                    {t('section.request')}
                  </InfoButton>
                  <DangerButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.ignoreGap(section.id, gap.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.gapIgnored'))
                    }}
                  >
                    {t('section.ignore')}
                  </DangerButton>
                </div>
              </div>
            ))}
          </article>

          {mode === 'draft' ? (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-aura-border pt-4">
              <PrimaryButton
                data-save-trigger
                disabled={!canWrite}
                onClick={() => {
                  const result = useCases.saveSection.execute(section.id)
                  if (result === 'conflict') {
                    telemetry.actionFinished('save', 'failure')
                    setConflictOpen(true)
                    return
                  }
                  telemetry.actionFinished('save', result === 'saved' ? 'success' : 'error')
                  setMessage(result === 'saved' ? t('section.saved') : t('section.saveFailed'))
                }}
              >
                {t('section.save')}
              </PrimaryButton>
              <AccentButton data-ask-ai-trigger disabled={!canWrite || generating} onClick={() => openDrawer(undefined)}>
                {t('section.askAi')}
              </AccentButton>
              <InfoButton
                data-ask-ai-trigger
                disabled={!canWrite || generating || eligibility === 'NOT_GENERATABLE'}
                onClick={() => openDrawer(canRegenerate ? 'regenerate' : 'improve')}
              >
                {t('workspace.regenerate')}
              </InfoButton>
              <PrimaryButton
                disabled={!canWrite}
                onClick={() => {
                  useCases.changeSection.submitForReview(section.id)
                  telemetry.actionFinished('submit', 'success')
                  setMessage(t('section.submitted'))
                }}
              >
                {t('section.submitReview')}
              </PrimaryButton>
            </div>
          ) : (
            <div className="mt-5 space-y-3 border-t border-aura-border pt-4">
              <InfoButton
                data-ask-ai-trigger
                disabled={!canWrite || generating || eligibility === 'NOT_GENERATABLE'}
                onClick={() => openDrawer(canRegenerate ? 'regenerate' : 'improve')}
              >
                {t('workspace.regenerate')}
              </InfoButton>
              <h3 className="m-0 text-sm font-semibold">{t('section.reviewTitle')}</h3>
              {REVIEW_OPTIONS.map((option) => {
                const label = t(`section.review.${option}`)
                return (
                <label key={option} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="review-decision"
                    checked={reviewDecision === label}
                    onChange={() => setReviewDecision(label)}
                  />
                  {label}
                </label>
                )
              })}
              <label className="block text-xs font-medium text-aura-muted">
                {t('section.comment')}
                <textarea
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                  className="mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
                  rows={3}
                />
              </label>
              <PrimaryButton
                disabled={!canWrite}
                onClick={() => {
                  if (!reviewDecision) {
                    telemetry.actionFinished('review', 'failure')
                    setMessage(t('section.selectDecision'))
                    return
                  }
                  useCases.changeSection.submitDecision(section.id, reviewDecision, reviewComment)
                  telemetry.actionFinished('review', 'success')
                  setMessage(t('section.reviewSubmitted', { decision: reviewDecision }))
                }}
              >
                {t('section.submitDecision')}
              </PrimaryButton>
            </div>
          )}
        </div>

        <aside aria-label={t('section.openComments', { count: openComments.length })} className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-3">
          <h2 className="m-0 text-sm font-semibold text-aura-text">{t('section.openComments', { count: openComments.length })}</h2>
          <ul className="mt-3 m-0 list-none space-y-3 p-0">
            {openComments.map((comment) => (
              <li key={comment.id} data-evidence-gap className="rounded-lg border border-aura-border bg-aura-primary-soft p-3">
                <p className="m-0 text-sm font-semibold text-aura-text">{comment.author}</p>
                <p className="mt-1 m-0 text-[13px] text-aura-text">{comment.body}</p>
                <div className="mt-2 flex gap-2">
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.resolveComment(section.id, comment.id)
                      telemetry.actionFinished('review', 'success')
                    }}
                  >
                    {t('section.resolve')}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.addComment(section.id, t('common.you'), t('section.replyBody', { author: comment.author }))
                      telemetry.actionFinished('review', 'success')
                      setMessage(t('section.replyStarted', { author: comment.author }))
                    }}
                  >
                    {t('section.reply')}
                  </SecondaryButton>
                </div>
              </li>
            ))}
          </ul>
          <h3 className="mb-0 mt-4 text-sm font-semibold">{t('section.resolved')}</h3>
          <ul className="mt-2 m-0 list-none space-y-2 p-0 text-[13px] text-aura-muted">
            {section.comments
              .filter((comment) => comment.status === 'resolved')
              .map((comment) => (
                <li key={comment.id}>
                  {comment.author}: {comment.body}
                </li>
              ))}
          </ul>
        </aside>
      </div>

      <DraftingDialog
        open={conflictOpen}
        titleId="version-conflict-title"
        title={t('section.conflict.title')}
        trigger="[data-save-trigger]"
        onClose={() => setConflictOpen(false)}
      >
        <p className="mt-2 text-sm text-aura-muted">{t('section.conflict.body')}</p>
        <p className="mt-3 text-sm">
          {t('section.conflict.yours')} <strong>v{section.version}</strong>
        </p>
        <p className="mt-1 text-sm">
          {t('section.conflict.latest')} <strong>v{section.latestVersion}</strong>
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <SecondaryButton
            onClick={() => {
              useCases.changeSection.viewVersion(section.id, section.latestVersion)
              setMessage(t('section.conflict.viewing'))
            }}
          >
            {t('section.conflict.view')}
          </SecondaryButton>
          <SecondaryButton
            onClick={() => {
              useCases.changeSection.merge(section.id)
              telemetry.actionFinished('save', 'success')
              setConflictOpen(false)
              setMessage(t('section.conflict.merged'))
            }}
          >
            {t('section.conflict.merge')}
          </SecondaryButton>
          <PrimaryButton
            onClick={() => {
              useCases.changeSection.discard(section.id)
              telemetry.actionFinished('save', 'success')
              setConflictOpen(false)
              setMessage(t('section.conflict.discarded'))
            }}
          >
            {t('section.conflict.discard')}
          </PrimaryButton>
        </div>
      </DraftingDialog>

      <AskAiDrawer
        open={askAiOpen}
        canWrite={canWrite}
        initialAction={drawerAction}
        eligibility={eligibility}
        draftingPreference={info?.draftingPreference}
        reviewContext={mode === 'review' ? buildReviewContext(section.comments) : undefined}
        onStatus={onStatus}
        onTenderClosed={onTenderClosed}
        onReload={reload}
        target={{
          tenderId: section.tenderId,
          tenderSectionRef: section.tenderSectionRef,
          sectionType: section.sectionType,
          currentText: section.paragraphs.join('\n\n'),
          ...(section.aiProvenance?.artefactId && section.aiProvenance.artefactVersionId
            ? { artefactId: section.aiProvenance.artefactId, baseVersionId: section.aiProvenance.artefactVersionId }
            : {}),
        }}
        onClose={() => setAskAiOpen(false)}
        onInsert={(text, mode, provenance, verdict) => {
          setFresh(verdict)
          if (mode === 'replace') useCases.changeSection.replaceBody(section.id, text, provenance)
          else useCases.changeSection.insertParagraph(section.id, text, provenance)
          telemetry.actionFinished('insert', 'success')
          setMessage(t('askAi.insertText'))
        }}
      />
    </div>
  )
}
