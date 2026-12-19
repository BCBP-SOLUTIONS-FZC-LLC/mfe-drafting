import { newRequestId } from '@bcbp-solutions-fzc-llc/frontend-sdk/core'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { OutlineSection } from '../../domain/entities/drafting'
import type { SectionContent } from '../../domain/entities/artefact'
import type { Run, RunSection } from '../../domain/entities/run'
import { canCancel, canRegenerate, canResume, canStartAgain, outlineIsEditable, progressValues, typeLabel } from '../../domain/rules/run'
import { APP_ID } from '../../shared/constants/app'
import { DraftingDialog } from '../components/drafting/DraftingDialog'
import { EligibilityNotice, EvidenceBadge } from '../components/drafting/Evidence'
import { NotFound } from '../components/drafting/LoadState'
import { OutlineEditor } from '../components/drafting/OutlineEditor'
import { ProblemNotice } from '../components/drafting/ProblemNotice'
import { QuotaNotice } from '../components/drafting/QuotaNotice'
import { failureText, RunStatusChip, SectionStateChip } from '../components/drafting/RunParts'
import { DangerButton, MessageBanner, PageHeader, Panel, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { useDependencies } from '../dependencies'
import { useDraftingAccess } from '../features/useDraftingAccess'
import { useNow } from '../features/useNow'
import { runActionNotice, type RunActionNotice, type RunOp } from '../features/runActions'
import { useRun } from '../features/useRun'
import { useRunArtefact } from '../features/useRunArtefact'
import { useWorkspaceRoot } from '../features/useWorkspaceRoot'

const TABS = ['outline', 'sections', 'facts', 'details'] as const
type Tab = (typeof TABS)[number]

/** The old fixture route `generate/:jobId`: sends a bookmark to the new shape, under the job's tender. */
export function LegacyGenerationRedirect() {
  const t = useT(APP_ID)
  const { jobId = '' } = useParams()
  const { useCases } = useDependencies()
  const [target, setTarget] = useState<string | null | undefined>()
  useEffect(() => {
    const controller = new AbortController()
    void useCases.getJob.execute(jobId, { signal: controller.signal }).then((job) => {
      if (!controller.signal.aborted) setTarget(job ? `/drafting/tenders/${job.tenderId ?? 'tender-1'}/generations/${job.id}` : null)
    })
    return () => controller.abort()
  }, [useCases, jobId])
  if (target === undefined) return <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p>
  if (target === null) return <NotFound>{t('generation.notFound')}</NotFound>
  return <Navigate to={target} replace />
}

/** C11: one long-form generation run, on W-2 (polling first, gateway events when they exist) and the run actions. */
export default function GenerationDashboardPage() {
  useRouteTemplate('/t/:slug/drafting/tenders/:tenderId/generations/:generationId')
  const { tenderId = '', generationId = '' } = useParams()
  // A key: another run starts with no state of the last one.
  return <RunView key={generationId} tenderId={tenderId} generationId={generationId} />
}

function useCatalogue(tenderId: string) {
  const { outlineCatalogue } = useDependencies()
  const [catalogue, setCatalogue] = useState<{ labels: Readonly<Record<string, string>>; skeleton: readonly string[] }>({ labels: {}, skeleton: [] })
  useEffect(() => {
    const controller = new AbortController()
    // Tender's labels are a nicety: without them a type reads as words, and nothing can be added.
    void outlineCatalogue.read(tenderId, { signal: controller.signal }).then(
      (c) => !controller.signal.aborted && setCatalogue(c),
      () => undefined,
    )
    return () => controller.abort()
  }, [outlineCatalogue, tenderId])
  return catalogue
}

function RunView({ tenderId, generationId }: { tenderId: string; generationId: string }) {
  const t = useT(APP_ID)
  const { canWrite } = useDraftingAccess()
  const { runs, telemetry } = useDependencies()
  const goTo = useNavigate()
  const root = useWorkspaceRoot()
  const [params, setParams] = useSearchParams()
  const { run, error, refetch, revision } = useRun(generationId)
  const art = useRunArtefact(run?.artefactId, revision)
  const catalogue = useCatalogue(tenderId)
  const now = useNow()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<RunActionNotice | undefined>()
  const [confirming, setConfirming] = useState(false)
  const [submitted, setSubmitted] = useState<{ status: string; version?: number } | undefined>()
  const [preview, setPreview] = useState<string | undefined>()

  const loaded = run !== undefined
  const failed = error !== undefined
  useEffect(() => {
    // One report per outcome: the first W-2 read that succeeded, or the first that failed.
    if (loaded || failed) telemetry.screenLoadFinished({ screen: 'generation', trigger: 'initial', outcome: loaded ? 'success' : 'error', seconds: 0 })
  }, [loaded, failed, telemetry])

  if (!run) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('app.title')} section={t('nav.generation')} actions={<Link to="/drafting" className="text-sm text-aura-primary no-underline">{t('common.back')}</Link>} />
        {error === undefined ? <p className="m-0 text-sm text-aura-muted">{t('run.loading')}</p> : <ProblemNotice error={error} onRetry={refetch} />}
      </div>
    )
  }

  const requested = params.get('tab')
  const tab: Tab = TABS.find((x) => x === requested) ?? (outlineIsEditable(run) ? 'outline' : 'sections')
  const labels = catalogue.labels
  const clamp = art.info?.currentVersion?.eligibility
  const building = submitted !== undefined && submitted.status === run.status && submitted.version === run.outline.version

  const act = async (op: RunOp, call: () => Promise<unknown>, onDone?: () => void) => {
    setBusy(true)
    setNotice(undefined)
    try {
      await call()
      onDone?.()
      refetch()
    } catch (err) {
      const n = runActionNotice(err, op)
      setNotice(n)
      if (n.reload) refetch()
    } finally {
      setBusy(false)
    }
  }
  const o = () => ({ signal: new AbortController().signal })
  const approve = (version: number) =>
    void act('approve', () => runs.approveOutline(run.generationId, version, o()), () => {
      telemetry.actionFinished('approve_outline', 'success')
      setSubmitted({ status: run.status, version: run.outline.version })
    })
  const revise = (version: number, sections: readonly OutlineSection[]) =>
    void act('revise', () => runs.reviseOutline(run.generationId, version, sections, o()), () => setSubmitted({ status: run.status, version: run.outline.version }))
  const regenerate = () => {
    const baseVersionId = art.info?.currentVersion?.id
    if (!baseVersionId) return
    void act(
      'regenerate',
      async () => {
        // One key per intent: a repeat of this click is the same regeneration (A-5 answers with the existing run).
        const handle = await runs.regenerateDocument(run.artefactId, { baseVersionId }, { ...o(), idempotencyKey: newRequestId() })
        telemetry.actionFinished('regenerate', 'success')
        goTo(`/drafting/tenders/${tenderId}/generations/${handle.generationId}`)
      },
    )
  }

  const setTab = (next: Tab) => setParams({ tab: next }, { replace: true })
  const off = !canWrite || busy

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('app.title')}
        section={t('nav.generation')}
        subtitle={t('run.subtitle')}
        actions={<Link to="/drafting" className="text-sm text-aura-primary no-underline">{t('common.back')}</Link>}
      />
      {canWrite ? null : <MessageBanner tone="warning">{t('permission.denied')}</MessageBanner>}

      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <RunStatusChip run={run} />
          {run.currentStage ? <span className="text-sm text-aura-muted">{t('run.stageLine', { stage: t(`run.stage.${run.currentStage}`) })}</span> : null}
        </div>
        <p className="mb-0 mt-2 text-sm">{t('run.progressLine', progressValues(run.progress))}</p>
        <div className="mt-2 space-y-1">
          <EligibilityNotice clamped={clamp?.clamped === true} clampReason={clamp?.clampReason} />
          <p className="m-0 text-xs text-aura-muted">{t('run.leave')}</p>
          {error !== undefined ? <MessageBanner tone="warning">{t('run.stale')}</MessageBanner> : null}
          {building ? (
            <p role="status" className="m-0 text-sm font-semibold">
              {t('run.building')}
            </p>
          ) : null}
        </div>
        <StatusBody run={run} />
        <div className="mt-3 flex flex-wrap gap-2">
          {canCancel(run.status) ? (
            <SecondaryButton id="run-cancel" disabled={off} onClick={() => setConfirming(true)}>
              {t('run.action.cancel')}
            </SecondaryButton>
          ) : null}
          {canResume(run) ? (
            <PrimaryButton disabled={off} onClick={() => void act('resume', () => runs.resume(run.generationId, o()))}>
              {t('run.action.resume')}
            </PrimaryButton>
          ) : null}
          {canRegenerate(run.status) ? (
            <PrimaryButton disabled={off || !art.info?.currentVersion} onClick={regenerate}>
              {t('run.action.regenerate')}
            </PrimaryButton>
          ) : null}
          {canStartAgain(run.status) ? (
            // ⚠ GUESS: a new run (W-1) is started by mfe-tender, which owns it; this opens the tender there. Blocked on Tender.
            <PrimaryButton disabled={!canWrite} onClick={() => navigate('tenders', `${root}/tenders/${tenderId}`)}>
              {t('run.action.startAgain')}
            </PrimaryButton>
          ) : null}
        </div>
        {canRegenerate(run.status) && art.info && !art.info.currentVersion ? <p className="mb-0 mt-2 text-xs text-aura-muted">{t('run.action.regenerateNoVersion')}</p> : null}
        {canStartAgain(run.status) ? <p className="mb-0 mt-2 text-xs text-aura-muted">{t('run.action.startAgainNote')}</p> : null}
        {notice ? (
          <div className="mt-3">
            {notice.messageKey ? (
              <MessageBanner tone="danger">
                <span role="alert">{t(notice.messageKey)}</span>
              </MessageBanner>
            ) : (
              <ProblemNotice error={notice.error} tenderId={tenderId} onRetry={refetch} onReload={refetch} />
            )}
          </div>
        ) : null}
      </Panel>

      <DraftingDialog open={confirming} titleId="run-cancel-title" title={t('run.action.cancelTitle')} onClose={() => setConfirming(false)} trigger="#run-cancel">
        <p className="mb-4 mt-3 text-sm text-aura-muted">{t('run.action.cancelBody')}</p>
        <div className="flex justify-center gap-2">
          <SecondaryButton onClick={() => setConfirming(false)}>{t('run.action.cancelKeep')}</SecondaryButton>
          <DangerButton
            disabled={busy}
            onClick={() => {
              setConfirming(false)
              void act('cancel', () => runs.cancel(run.generationId, undefined, o()))
            }}
          >
            {t('run.action.cancelConfirm')}
          </DangerButton>
        </div>
      </DraftingDialog>

      <div role="tablist" aria-label={t('run.tabs')} className="flex gap-1 border-b border-aura-border">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`run-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="run-tabpanel"
            onClick={() => setTab(id)}
            className={`cursor-pointer border-0 border-b-2 bg-transparent px-3 py-2 text-sm ${tab === id ? 'border-[#8b5cf6] font-semibold text-aura-text' : 'border-transparent text-aura-muted'}`}
          >
            {t(`run.tab.${id}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="run-tabpanel" aria-labelledby={`run-tab-${tab}`}>
        {tab === 'outline' ? (
          <Panel title={t('run.outline.title')}>
            {outlineIsEditable(run) ? (
              <OutlineEditor
                key={run.outline.version}
                outline={run.outline}
                version={run.outline.version!}
                labels={labels}
                skeleton={catalogue.skeleton}
                canEdit={canWrite}
                busy={busy || building}
                now={now}
                onApprove={approve}
                onSubmit={revise}
              />
            ) : (
              <ReadOnlyOutline run={run} labels={labels} />
            )}
          </Panel>
        ) : null}
        {tab === 'sections' ? (
          <Panel title={t('run.tab.sections')}>
            <SectionList run={run} labels={labels} art={art} preview={preview} onPreview={setPreview} tenderId={tenderId} />
          </Panel>
        ) : null}
        {tab === 'facts' ? <FactsPanel run={run} /> : null}
        {tab === 'details' ? <DetailsPanel run={run} version={art.version} /> : null}
      </div>
    </div>
  )
}

/** What the status says beyond its chip: why it is paused, why it failed, what is kept. */
function StatusBody({ run }: { run: Run }) {
  const t = useT(APP_ID)
  let body: ReactNode = null
  if (run.status === 'pending' || run.status === 'outline_building' || run.status === 'complete') {
    body = <p className="m-0 text-sm text-aura-muted">{t(`run.note.${run.status}`)}</p>
  } else if (run.status === 'suspended') {
    body =
      run.failureReason === 'quota_exhausted' ? (
        <>
          <p className="m-0 text-sm text-aura-muted">{t('run.note.paused.quota')}</p>
          <QuotaNotice />
        </>
      ) : (
        <p className="m-0 text-sm text-aura-muted">{t(run.failureReason === 'tenant_suspended' ? 'run.note.paused.tenant' : 'run.note.paused.other')}</p>
      )
  } else if (run.status === 'failed') {
    body = (
      <>
        <p className="m-0 text-sm text-aura-muted" role="alert">{failureText(t, run.failureReason, run.outline)}</p>
        <p className="m-0 text-xs text-aura-muted">{t('run.note.stayReadable')}</p>
      </>
    )
  } else if (run.status === 'cancelled') {
    body = <p className="m-0 text-xs text-aura-muted">{t('run.note.stayReadable')}</p>
  }
  return body ? <div className="mt-3 space-y-2">{body}</div> : null
}

function ReadOnlyOutline({ run, labels }: { run: Run; labels: Readonly<Record<string, string>> }) {
  const t = useT(APP_ID)
  const { outline } = run
  return (
    <div className="space-y-2">
      <p className="m-0 text-sm text-aura-muted">{t(`run.outline.state.${outline.state}`)}</p>
      {outline.version !== undefined ? <p className="m-0 text-xs text-aura-muted">{t('run.outline.version', { n: outline.version })}</p> : null}
      {outline.sections.length === 0 ? null : (
        <ol aria-label={t('run.outline.entries')} className="m-0 list-decimal space-y-1 ps-6 text-sm">
          {outline.sections.map((e) => (
            <li key={e.ref}>{typeLabel(labels, e.type)}</li>
          ))}
        </ol>
      )}
    </div>
  )
}

function SectionList({
  run,
  labels,
  art,
  preview,
  onPreview,
  tenderId,
}: {
  run: Run
  labels: Readonly<Record<string, string>>
  art: ReturnType<typeof useRunArtefact>
  preview: string | undefined
  onPreview: (ref: string | undefined) => void
  tenderId: string
}) {
  const t = useT(APP_ID)
  if (run.sections.length === 0) return <p className="m-0 text-sm text-aura-muted">{t('run.sections.empty')}</p>
  const selected = run.sections.find((s) => s.ref === preview)
  return (
    <div className="space-y-3">
      <ul className="m-0 list-none space-y-3 p-0">
        {run.sections.map((s) => {
          const type = art.sections.get(s.ref)?.sectionType || run.outline.sections.find((e) => e.ref === s.ref)?.type
          const readable = s.state === 'complete' && s.sectionVersionNo !== undefined
          return (
            <li key={s.ref} className="rounded-xl border border-aura-border px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0">
                  {readable ? (
                    <button type="button" aria-label={t('run.sections.preview', { ref: s.ref })} onClick={() => onPreview(s.ref)} className="cursor-pointer border-0 bg-transparent p-0 text-start font-medium text-aura-primary">
                      {s.ref}
                    </button>
                  ) : (
                    <span className="font-medium text-aura-text">{s.ref}</span>
                  )}
                  {type ? <span className="ms-2 text-xs text-aura-muted">{typeLabel(labels, type)}</span> : null}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <SectionStateChip state={s.state} />
                  {s.state === 'complete' ? <EvidenceBadge tier={s.evidenceTier ?? 'NOT_COMPUTED'} /> : null}
                  {art.sections.get(s.ref)?.isFoundation ? <span className="text-xs font-semibold text-aura-muted">{t('run.sections.foundation')}</span> : null}
                  {s.flaggedForReview ? <span className="text-xs font-semibold text-amber-800">{t('run.sections.flagged')}</span> : null}
                </span>
              </div>
              <SectionReason section={s} outline={run.outline} />
            </li>
          )
        })}
      </ul>
      {selected && selected.sectionVersionNo !== undefined ? (
        <SectionPreview key={selected.ref} run={run} section={selected} versionNo={selected.sectionVersionNo} tenderId={tenderId} onClose={() => onPreview(undefined)} />
      ) : null}
    </div>
  )
}

function SectionReason({ section, outline }: { section: RunSection; outline: Run['outline'] }) {
  const t = useT(APP_ID)
  if (section.state === 'gap') {
    return <p className="mb-0 mt-2 text-xs text-aura-muted">{section.gapReason ? t('run.sections.gap', { reason: section.gapReason }) : t('run.sections.gapNoReason')}</p>
  }
  if (section.state === 'failed') return <p className="mb-0 mt-2 text-xs text-aura-muted">{failureText(t, section.failureReason, outline)}</p>
  return null
}

/** A-9: the stored text of this section version (cached for the session: immutable), read only on a click. */
function SectionPreview({ run, section, versionNo, tenderId, onClose }: { run: Run; section: RunSection; versionNo: number; tenderId: string; onClose: () => void }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const [state, setState] = useState<{ content: SectionContent } | { error: unknown } | undefined>()
  useEffect(() => {
    let live = true
    stored.readSection(run.artefactId, section.ref, versionNo).then(
      (content) => live && setState({ content }),
      (error: unknown) => live && setState({ error }),
    )
    return () => {
      live = false
    }
  }, [stored, run.artefactId, section.ref, versionNo])
  return (
    <section aria-label={t('run.sections.previewTitle')} className="space-y-2 rounded-xl border border-aura-border bg-aura-hover px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold">
          {section.ref} · {t('run.sections.version', { no: versionNo })}
        </h3>
        <span className="flex gap-2">
          <Link to={`/drafting/tenders/${tenderId}/sections/${section.ref}`} className="text-sm text-aura-primary no-underline">
            {t('run.sections.openWorkspace')}
          </Link>
          <SecondaryButton onClick={onClose}>{t('run.sections.close')}</SecondaryButton>
        </span>
      </div>
      {state === undefined ? <p className="m-0 text-sm text-aura-muted">{t('run.sections.previewLoading')}</p> : null}
      {state && 'error' in state ? <ProblemNotice error={state.error} context={{ op: 'read' }} tenderId={tenderId} /> : null}
      {state && 'content' in state ? (
        <>
          <EvidenceBadge tier={state.content.evidenceTier} />
          <p className="m-0 whitespace-pre-wrap text-sm">{state.content.content}</p>
        </>
      ) : null}
    </section>
  )
}

function FactsPanel({ run }: { run: Run }) {
  const t = useT(APP_ID)
  const facts = Object.entries(run.establishedFacts)
  return (
    <Panel title={t('run.facts.title')}>
      {facts.length === 0 ? (
        <p className="m-0 text-sm text-aura-muted">{t('run.facts.empty')}</p>
      ) : (
        <dl className="m-0 grid gap-1 text-sm">
          {facts.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-3">
              <dt className="text-aura-muted">{key}</dt>
              <dd className="m-0">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mb-0 mt-3 text-sm">
        <span className="font-semibold">{t('run.facts.coherence')}: </span>
        {t(`run.facts.coherence.${run.coherence.verdict}`)}
        {run.coherence.computedAt ? <span className="text-xs text-aura-muted"> · {t('run.facts.computedAt', { date: formatDate(new Date(run.coherence.computedAt), { dateStyle: 'medium', timeStyle: 'short' }) })}</span> : null}
      </p>
    </Panel>
  )
}

function DetailsPanel({ run, version }: { run: Run; version: ReturnType<typeof useRunArtefact>['version'] }) {
  const t = useT(APP_ID)
  const [copied, setCopied] = useState(false)
  const unknown = t('run.details.unknown')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(run.generationId)
      setCopied(true)
    } catch {
      // Clipboard access can be refused; the id is on the page to read.
    }
  }
  return (
    <Panel title={t('run.tab.details')}>
      {run.scopeNarrowed ? <MessageBanner tone="warning">{t('run.details.scopeNarrowed')}</MessageBanner> : null}
      <dl className="m-0 grid gap-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-aura-muted">{t('run.details.domainProfile')}</dt>
          <dd className="m-0">{version?.domainProfileVersion ?? unknown}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-aura-muted">{t('run.details.languagePack')}</dt>
          <dd className="m-0">{version?.languagePackVersion ?? unknown}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-aura-muted">{t('run.details.origin')}</dt>
          <dd className="m-0">{run.origin}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-aura-muted">{t('run.details.generationId')}</dt>
          <dd className="m-0 flex items-center gap-2">
            <code>{run.generationId}</code>
            <SecondaryButton onClick={() => void copy()}>{copied ? t('run.details.copied') : t('run.details.copy')}</SecondaryButton>
          </dd>
        </div>
      </dl>
    </Panel>
  )
}
