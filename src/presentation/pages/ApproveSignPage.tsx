import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRouteTemplate, useStepUp, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import { DraftingDialog } from '../components/drafting/DraftingDialog'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { EvidenceTierBadge, MessageBanner, PageHeader, Panel, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { useDependencies } from '../dependencies'
import { ProblemNotice } from '../components/drafting/ProblemNotice'
import { listAllSections } from '../../application/use-cases/versionText'
import { rollupTier } from '../../domain/rules/evidence'
import { useAsync } from '../features/useAsync'
import { useRefetchOnFocus } from '../features/useRefetchOnFocus'
import { useApproval } from '../features/useDraftingData'
import { useDraftingAccess } from '../features/useDraftingAccess'

const humanise = (s: string) => {
  const spaced = s.replace(/_/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/**
 * C10's AI evidence summary (LLM spec §2.3): the roll-up of the section tiers of the Deliverable's artefact, read
 * from A-4. Any section that is not graded makes the whole roll-up "Not graded"; nothing here calls A-8.
 */
function AiRollup({ artefactId }: { artefactId: string }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const sections = useAsync('artefact-sections', (signal) => listAllSections(stored, artefactId, signal), artefactId)
  useRefetchOnFocus(sections.reload)
  if (sections.error !== undefined && !sections.data) {
    return <ProblemNotice error={sections.error} context={{ op: 'read' }} onRetry={sections.reload} />
  }
  if (!sections.data) return <p className="m-0 text-xs text-aura-muted">{t('common.loading')}</p>
  const roll = rollupTier(sections.data, (s) => s.evidenceTier)
  const lowest = roll.lowest ? humanise(roll.lowest.sectionType) : undefined
  const tier = t(`tier.${roll.tier}`)
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-aura-muted">{t('approve.llmEvidence')}</dt>
      <dd className="m-0 flex items-center gap-2">
        <EvidenceTierBadge tier={roll.tier} />
        <span className="text-xs text-aura-muted">
          {roll.tier === 'SUPPORTED' || !lowest ? null : t('approve.llmRollup', { tier, section: lowest })}
        </span>
      </dd>
    </div>
  )
}

export default function ApproveSignPage() {
  useRouteTemplate('/t/:slug/drafting/approve/:deliverableId')
  const t = useT(APP_ID)
  const stepUp = useStepUp()
  const { canWrite } = useDraftingAccess()
  const { useCases, telemetry } = useDependencies()
  const { deliverableId = '' } = useParams()
  const loaded = useApproval(deliverableId)
  const record = loaded.data
  const [message, setMessage] = useState<string | null>(null)
  const [mfaOpen, setMfaOpen] = useState(false)
  const [stepUpError, setStepUpError] = useState(false)

  if (record === null) return <NotFound>{t('approve.notFound')}</NotFound>
  if (!record) return <LoadState failed={loaded.failed} retry={loaded.retry} />

  function completeSignature() {
    useCases.signApproval.execute(record!.id)
    telemetry.actionFinished('sign', 'success')
    setMessage(t('approve.signedMessage'))
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('app.title')}
        section={t('nav.approve')}
        subtitle={record.deliverableName}
        actions={
          <Link to="/drafting" className="text-sm text-aura-primary no-underline">
            {t('common.back')}
          </Link>
        }
      />

      <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-4">
        <EvidenceTierBadge tier={record.evidenceTier} />
      </div>

      {canWrite ? null : <MessageBanner tone="warning">{t('permission.denied')}</MessageBanner>}
      {stepUp.needed ? <MessageBanner tone="warning">{t('approve.mfaBanner')}</MessageBanner> : null}
      {message ? <MessageBanner tone="success">{message}</MessageBanner> : null}
      {stepUpError ? <MessageBanner tone="danger">{t('approve.stepUpFailed')}</MessageBanner> : null}
      {record.signed ? <MessageBanner tone="success">{t('approve.signed')}</MessageBanner> : null}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel title={t('approve.evidence')}>
          <dl className="m-0 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-aura-muted">{t('approve.grade')}</dt>
              <dd className="m-0">
                <EvidenceTierBadge tier={record.evidenceTier} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">{t('approve.supported')}</dt>
              <dd className="m-0 font-semibold">{record.supportedClaims}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">{t('approve.openComments')}</dt>
              <dd className="m-0 font-semibold">{record.openComments}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">{t('approve.openGaps')}</dt>
              <dd className="m-0 font-semibold">{record.openGaps}</dd>
            </div>
            {record.artefactId ? <AiRollup artefactId={record.artefactId} /> : null}
          </dl>
        </Panel>

        <Panel title={t('approve.preview')}>
          <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-aura-border bg-aura-canvas text-sm text-aura-muted">
            {t('approve.noPdf')}
          </div>
          <p className="mt-3 m-0 text-xs text-aura-muted">{t('approve.hash')}</p>
          <p className="m-0 mt-1 font-mono text-sm">{t('approve.hashValue', { hash: record.hash })}</p>
        </Panel>
      </div>

      <Panel title={t('approve.declaration')}>
        <p className="m-0 text-sm text-aura-muted">{t('approve.declarationBody')}</p>
        <p className="mt-3 m-0 text-sm">
          {t('approve.signature')} <strong>{record.signatureAvailable ? t('approve.available') : t('approve.unavailable')}</strong>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <PrimaryButton
            data-approve-trigger
            disabled={!canWrite || record.signed || !record.signatureAvailable}
            onClick={() => {
              if (stepUp.needed) {
                telemetry.stepUpRequested()
                setStepUpError(false)
                void stepUp.reauthenticate().then(
                  () => {
                    telemetry.stepUpFinished('success')
                    completeSignature()
                  },
                  () => {
                    telemetry.stepUpFinished('failure')
                    telemetry.actionFinished('sign', 'failure')
                    setStepUpError(true)
                  },
                )
                return
              }
              setMfaOpen(true)
            }}
          >
            {stepUp.needed ? t('approve.reauthenticate') : t('approve.sign')}
          </PrimaryButton>
        </div>
      </Panel>

      <DraftingDialog
        open={mfaOpen}
        titleId="mfa-title"
        title={t('approve.mfaTitle')}
        trigger="[data-approve-trigger]"
        onClose={() => setMfaOpen(false)}
      >
        <p className="mt-3 text-sm text-aura-muted">{t('approve.mfaBody')}</p>
        <div className="mt-5 flex justify-center gap-2">
          <PrimaryButton
            onClick={() => {
              setMfaOpen(false)
              completeSignature()
            }}
          >
            {t('approve.verify')}
          </PrimaryButton>
          <SecondaryButton onClick={() => setMfaOpen(false)}>{t('common.cancel')}</SecondaryButton>
        </div>
      </DraftingDialog>
    </div>
  )
}
