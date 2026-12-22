import { useState, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import { AskAiDrawer, type Suggestion } from '../components/drafting/AskAiDrawer'
import { DraftingDialog } from '../components/drafting/DraftingDialog'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { AccentButton, DangerButton, EvidenceTierBadge, InfoButton, MessageBanner, PageHeader, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import type { PassageAction, PassageSelection } from '../../domain/rules/passage'
import { docFromParagraphs } from '../../domain/entities/richText'
import { SectionEditor, type SectionEditorHandle } from '../components/drafting/SectionEditor'
import { useDependencies } from '../dependencies'
import { useSection } from '../features/useDraftingData'
import { useDraftingAccess } from '../features/useDraftingAccess'
import type { SectionMode } from '../../domain/entities/drafting'

const REVIEW_OPTIONS = ['approve', 'return', 'accept'] as const

export default function SectionWorkspacePage() {
  useRouteTemplate('/t/:slug/drafting/sections/:sectionId')
  const t = useT(APP_ID)
  const { canWrite } = useDraftingAccess()
  const { useCases, telemetry, documents } = useDependencies()
  const { sectionId = '' } = useParams()
  const [params] = useSearchParams()
  const mode = (params.get('mode') === 'review' ? 'review' : 'draft') as SectionMode
  const loaded = useSection(sectionId)
  const section = loaded.data
  const [message, setMessage] = useState<string | null>(null)
  const [askAiOpen, setAskAiOpen] = useState(false)
  const [passage, setPassage] = useState<{ action: PassageAction; selection: PassageSelection; request: number } | null>(null)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const editor = useRef<SectionEditorHandle>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [conflictOpen, setConflictOpen] = useState(false)
  const [reviewDecision, setReviewDecision] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [sourceQuery, setSourceQuery] = useState('')

  if (section === null) return <NotFound>{t('section.notFound')}</NotFound>
  if (!section) return <LoadState failed={loaded.failed} retry={loaded.retry} />

  const query = sourceQuery.trim().toLowerCase()
  const sources = section.sources.filter((source) => {
    if (!query) return true
    return `${source.name} ${source.quote} ${source.whySelected}`.toLowerCase().includes(query)
  })
  const editable = canWrite && mode === 'draft'
  // Built on each render: the editor compares documents, not objects.
  const body = section.content ?? docFromParagraphs(section.paragraphs)
  const preview = suggestion
    ? { text: suggestion.text, ...(passage && passage.action !== 'ask' ? { replaces: passage.selection } : {}) }
    : null

  async function openFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      editor.current?.load(await documents.readDocx(await file.arrayBuffer()))
      setMessage(t('docx.opened', { name: file.name }))
    } catch {
      setMessage(t('docx.openFailed'))
    }
  }

  async function download() {
    try {
      const blob = await documents.writeDocx(section!.heading, editor.current!.content())
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${section!.sectionName}.docx`
      link.click()
      URL.revokeObjectURL(link.href)
    } catch {
      setMessage(t('docx.downloadFailed'))
    }
  }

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

      <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <EvidenceTierBadge tier={section.evidenceTier} />
          {section.editedSinceCheck ? <span className="text-xs font-medium text-amber-800">{t('section.notRechecked')}</span> : null}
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
        <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-4">
          <EvidenceTierBadge tier={section.evidenceTier} />
          {section.editedSinceCheck ? <span className="text-xs font-medium text-amber-800">{t('section.notRechecked')}</span> : null}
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

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <main className="min-w-0 rounded-[18px] border border-aura-border bg-white px-6 py-8 shadow-dash dark:bg-aura-surface sm:px-14">
          <div className="mx-auto max-w-4xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="ms-auto flex gap-2">
                <SecondaryButton disabled={!editable} onClick={() => picker.current?.click()}>{t('docx.open')}</SecondaryButton>
                <SecondaryButton onClick={() => void download()}>{t('docx.download')}</SecondaryButton>
                <input ref={picker} type="file" accept=".docx" hidden aria-label={t('docx.open')} onChange={(event) => void openFile(event.target)} />
              </div>
          </div>
          <article className="flex flex-col gap-6 text-base leading-7 text-aura-text" style={{ fontFamily: 'Inter, sans-serif' }}>
            <h2 className="m-0 text-3xl font-bold">{section.heading}</h2>
            <SectionEditor
              ref={editor}
              key={section.id}
              content={body}
              editable={editable}
              label={t('section.editorLabel')}
              marker={section.sources.length > 0 ? '[1]' : ''}
              onChange={(content) => useCases.changeSection.editBody(section.id, content)}
              preview={preview}
              onPassageAction={(action, selection) => {
                setPassage({ action, selection, request: (passage?.request ?? 0) + 1 })
                setAskAiOpen(true)
              }}
            />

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
              <InfoButton
                disabled={!canWrite}
                onClick={() => {
                  useCases.changeSection.insertParagraph(section.id, t('section.regenerateParagraph'))
                  telemetry.actionFinished('regenerate', 'success')
                  setMessage(t('section.regenerateQueued'))
                }}
              >
                {t('section.regenerate')}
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
          {suggestion ? (
            <div
              role="group"
              aria-label={t('suggestion.label')}
              className="sticky bottom-4 z-20 mx-auto mt-4 flex w-fit items-center gap-3 rounded-xl bg-gray-900 px-4 py-2 text-sm text-white shadow-xl"
            >
              <span>{t(suggestion.canAccept ? 'suggestion.label' : 'suggestion.confirmFirst')}</span>
              <button type="button" onClick={suggestion.reject} className="cursor-pointer rounded-lg border-0 bg-red-950 px-3 py-1.5 font-semibold text-red-200">
                {t('suggestion.reject')}
              </button>
              <button type="button" disabled={!suggestion.canAccept} onClick={suggestion.accept} className="cursor-pointer rounded-lg border-0 bg-emerald-700 px-3 py-1.5 font-semibold text-white disabled:opacity-60">
                {t('suggestion.accept')}
              </button>
            </div>
          ) : null}
          </div>
        </main>

        <div className="flex flex-col gap-3 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)]">
          <nav className="flex gap-2" aria-label={t('panel.label')}>
            <button
              type="button"
              data-ask-ai-trigger
              disabled={!canWrite}
              aria-pressed={askAiOpen}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${askAiOpen ? 'border-[#8b5cf6] bg-[#8b5cf6] text-white' : 'border-aura-border bg-transparent text-aura-muted'}`}
              onClick={() => {
                setPassage(null)
                setAskAiOpen(true)
              }}
            >
              {t('section.askAi')}
            </button>
            <button
              type="button"
              aria-pressed={!askAiOpen}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${askAiOpen ? 'border-aura-border bg-transparent text-aura-muted' : 'border-[#8b5cf6] bg-[#8b5cf6] text-white'}`}
              onClick={() => setAskAiOpen(false)}
            >
              {t('panel.context')}
            </button>
          </nav>
      <AskAiDrawer
        // Each use of the selection menu starts the drawer afresh, with that passage and action.
        key={passage ? `passage-${passage.request}` : 'section'}
        passage={passage ?? undefined}
        onSuggestion={setSuggestion}
        open={askAiOpen}
        canWrite={canWrite}
        target={{
          tenderId: section.tenderId,
          tenderSectionRef: section.tenderSectionRef,
          sectionType: section.sectionType,
          ...(section.aiProvenance?.artefactId && section.aiProvenance.artefactVersionId
            && !section.aiProvenance.passage
            ? { artefactId: section.aiProvenance.artefactId, baseVersionId: section.aiProvenance.artefactVersionId }
            : {}),
        }}
        onClose={() => setAskAiOpen(false)}
        onInsert={(text, mode, provenance) => {
          if (passage) {
            const applied = editor.current?.applyPassage(mode, passage.selection, text) ?? false
            if (applied) useCases.changeSection.markPassage(section.id, provenance)
            telemetry.actionFinished('insert', applied ? 'success' : 'failure')
            setMessage(t(applied ? 'askAi.insertText' : 'selection.changed'))
            return
          }
          if (mode === 'replace') useCases.changeSection.replaceBody(section.id, text, provenance)
          else useCases.changeSection.insertParagraph(section.id, text, provenance)
          telemetry.actionFinished('insert', 'success')
          setMessage(t('askAi.insertText'))
        }}
      />
          {askAiOpen ? null : (
            <div className="min-h-0 space-y-3 overflow-y-auto">
        <aside className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-3">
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
        <aside className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-3">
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
          )}
        </div>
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
    </div>
  )
}
