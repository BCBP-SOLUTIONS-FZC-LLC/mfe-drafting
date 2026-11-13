import { useState } from 'react'
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import { AskAiDrawer } from '../components/drafting/AskAiDrawer'
import { DraftingDialog } from '../components/drafting/DraftingDialog'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { EvidenceGradeBadge, MessageBanner, PageHeader, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { useDependencies } from '../dependencies'
import { useSection } from '../features/useDraftingData'
import { useDraftingAccess } from '../features/useDraftingAccess'
import type { AppShellOutletContext } from '../../shared/types/appShellContext'
import type { SectionMode } from '../../domain/entities/drafting'

const REVIEW_OPTIONS = ['approve', 'return', 'accept'] as const

export default function SectionWorkspacePage() {
  useRouteTemplate('/t/:slug/drafting/sections/:sectionId')
  const t = useT(APP_ID)
  const { canWrite } = useDraftingAccess()
  const { useCases, telemetry } = useDependencies()
  const { search } = useOutletContext<AppShellOutletContext>()
  const { sectionId = '' } = useParams()
  const [params] = useSearchParams()
  const mode = (params.get('mode') === 'review' ? 'review' : 'draft') as SectionMode
  const loaded = useSection(sectionId)
  const section = loaded.data
  const [message, setMessage] = useState<string | null>(null)
  const [askAiOpen, setAskAiOpen] = useState(false)
  const [conflictOpen, setConflictOpen] = useState(false)
  const [reviewDecision, setReviewDecision] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [sourceQuery, setSourceQuery] = useState('')

  if (section === null) return <NotFound>{t('section.notFound')}</NotFound>
  if (!section) return <LoadState failed={loaded.failed} retry={loaded.retry} />

  const query = `${search} ${sourceQuery}`.trim().toLowerCase()
  const sources = section.sources.filter((source) => {
    if (!query) return true
    return `${source.name} ${source.quote} ${source.whySelected}`.toLowerCase().includes(query)
  })
  const openClaims = section.unsupportedClaims.filter((claim) => !claim.disposition || claim.disposition === 'open')
  const gaps = section.gaps.filter((gap) => gap.disposition !== 'ignored')
  const openComments = section.comments.filter((comment) => comment.status === 'open')
  const versions = [...new Set([section.version, section.latestVersion])]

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

      <div className="rounded-xl border border-aura-border bg-white shadow-sm dark:bg-aura-surface">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <EvidenceGradeBadge grade={section.grade} />
          <label className="text-sm text-aura-muted">
            {t('section.version')}{' '}
            <select
              aria-label={t('section.version')}
              className="ms-1 rounded-md border border-aura-border px-2 py-1 text-sm text-aura-text"
              value={section.viewingVersion}
              onChange={(event) => useCases.changeSection.viewVersion(section.id, Number(event.target.value))}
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
          <div className="ms-auto flex gap-2">
            <Link to="?mode=draft" className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === 'draft' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'}`}>
              {t('common.draft')}
            </Link>
            <Link to="?mode=review" className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${mode === 'review' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'}`}>
              {t('common.review')}
            </Link>
          </div>
        </div>
      </div>

      {canWrite ? null : <MessageBanner tone="warning">{t('permission.denied')}</MessageBanner>}
      {message ? <MessageBanner tone="info">{message}</MessageBanner> : null}

      {mode === 'review' ? (
        <div className="rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface">
          <EvidenceGradeBadge grade={section.grade} />
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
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
        <aside className="rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface">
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
                <div className="mt-2">
                  <EvidenceGradeBadge grade={source.confidence} />
                </div>
                <p className="mt-2 rounded bg-indigo-50 px-2 py-1 font-mono text-[12px] text-indigo-900">{source.quote}</p>
                <p className="mt-2 text-xs text-aura-muted">{t('section.whySelected', { reason: source.whySelected })}</p>
              </li>
            ))}
          </ul>
        </aside>

        <main className="rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface">
          <article className="space-y-4 text-sm leading-6 text-aura-text" style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}>
            <h3 className="m-0 text-xl font-semibold">{section.heading}</h3>
            {section.paragraphs.map((paragraph, index) => (
              <p key={paragraph} className="m-0">
                {paragraph}{' '}
                {index === 0 && section.sources.length > 0 ? (
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-800">[1]</span>
                ) : null}
              </p>
            ))}

            {openClaims.map((claim) => (
              <div key={claim.id} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-amber-950">
                <p className="m-0 font-medium">{claim.text}</p>
                <p className="mt-2 m-0 text-xs">{t('section.noEvidence')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.insertParagraph(section.id, t('section.citationParagraph', { claim: claim.text }))
                      telemetry.actionFinished('insert', 'success')
                      setMessage(t('section.citationAdded'))
                    }}
                  >
                    {t('section.addCitation')}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.removeClaim(section.id, claim.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.statementRemoved'))
                    }}
                  >
                    {t('section.removeStatement')}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.acceptClaim(section.id, claim.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.riskAccepted'))
                    }}
                  >
                    {t('section.acceptRisk')}
                  </SecondaryButton>
                </div>
              </div>
            ))}

            {gaps.map((gap) => (
              <div key={gap.id} className="rounded-lg border border-dashed border-red-400 bg-red-50/60 px-3 py-3 text-red-900">
                <p className="m-0 text-xs font-semibold uppercase tracking-wide">{t('section.missing')}</p>
                <p className="mt-1 m-0 font-medium">{gap.title}</p>
                <p className="mt-1 m-0 text-xs">{gap.requirement}</p>
                {gap.disposition === 'requested' ? <p className="mt-2 m-0 text-xs">{t('section.requested')}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <SecondaryButton
                    disabled={!canWrite || gap.disposition === 'requested'}
                    onClick={() => {
                      useCases.changeSection.requestGap(section.id, gap.id)
                      telemetry.actionFinished('submit', 'success')
                      setMessage(t('section.requested'))
                    }}
                  >
                    {t('section.request')}
                  </SecondaryButton>
                  <SecondaryButton
                    disabled={!canWrite}
                    onClick={() => {
                      useCases.changeSection.ignoreGap(section.id, gap.id)
                      telemetry.actionFinished('save', 'success')
                      setMessage(t('section.gapIgnored'))
                    }}
                  >
                    {t('section.ignore')}
                  </SecondaryButton>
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
              <SecondaryButton data-ask-ai-trigger disabled={!canWrite} onClick={() => setAskAiOpen(true)}>
                {t('section.askAi')}
              </SecondaryButton>
              <SecondaryButton
                disabled={!canWrite}
                onClick={() => {
                  useCases.changeSection.insertParagraph(section.id, t('section.regenerateParagraph'))
                  telemetry.actionFinished('regenerate', 'success')
                  setMessage(t('section.regenerateQueued'))
                }}
              >
                {t('section.regenerate')}
              </SecondaryButton>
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
        </main>

        <aside className="rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface">
          <h2 className="m-0 text-sm font-semibold text-purple-700">{t('section.openComments', { count: openComments.length })}</h2>
          <ul className="mt-3 m-0 list-none space-y-3 p-0">
            {openComments.map((comment) => (
              <li key={comment.id} className="rounded-lg border border-purple-200 bg-purple-50/50 p-3">
                <p className="m-0 text-sm font-semibold text-purple-900">{comment.author}</p>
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
        onClose={() => setAskAiOpen(false)}
        onInsert={(text) => {
          useCases.changeSection.insertParagraph(section.id, text)
          telemetry.actionFinished('insert', 'success')
          setMessage(text)
        }}
      />
    </div>
  )
}
