import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import { EvidenceTierBadge, PageHeader, Panel, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { useApproval, useJobs, useSectionList } from '../features/useDraftingData'

export default function DraftingHomePage() {
  useRouteTemplate('/t/:slug/drafting')
  const t = useT(APP_ID)
  const [search, setSearch] = useState('')
  const sections = useSectionList()
  const jobs = useJobs()
  const approval = useApproval('apr-tech-1')
  const query = search.trim().toLowerCase()
  const visibleSections = (sections.data ?? []).filter((section) => {
    if (!query) return true
    return `${section.name} ${section.deliverable}`.toLowerCase().includes(query)
  })
  const primaryJob = jobs.data?.find((job) => job.id === 'gen-tech-1') ?? jobs.data?.[0]
  const base = '/drafting'

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('app.title')}
        section={t('nav.overview')}
        subtitle={t('home.subtitle')}
        actions={
          <Link to={`${base}/ask`}>
            <SecondaryButton>{t('ask.homeLink')}</SecondaryButton>
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title={t('home.sections')}>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('header.searchDrafting')}
            className="mb-3 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
            aria-label={t('header.searchDrafting')}
          />
          {sections.data ? (
            visibleSections.length > 0 ? (
              <ul className="m-0 list-none space-y-2 p-0">
                {visibleSections.map((section) => (
                  <li key={section.id}>
                    <Link
                      to={`${base}/tenders/${encodeURIComponent(section.tenderId)}/sections/${encodeURIComponent(section.tenderSectionRef)}?mode=${section.mode}`}
                      className="block rounded-lg border border-aura-border px-3 py-2 text-sm no-underline hover:bg-aura-hover"
                    >
                      <span className="font-medium text-aura-text">{section.name}</span>
                      <span className="mt-0.5 block text-xs text-aura-muted">
                        {section.deliverable} · {t(`home.mode.${section.mode}`)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-aura-muted">{t('home.noMatch')}</p>
            )
          ) : (
            <LoadState failed={sections.failed} retry={sections.retry} />
          )}
        </Panel>

        <Panel title={t('home.generation')} actions={primaryJob ? <span className="text-xs text-aura-muted">{t(`generation.status.${primaryJob.status}`)}</span> : undefined}>
          {jobs.data ? (
            primaryJob ? (
              <>
                <p className="m-0 text-sm text-aura-muted">{primaryJob.title}</p>
                <p className="mt-2 text-2xl font-semibold text-aura-text">{primaryJob.progress}%</p>
                <p className="mt-1 text-xs text-aura-muted">{t(`generation.stage.${primaryJob.currentStage}`)}</p>
                <div className="mt-3">
                  <Link to={`${base}/tenders/${primaryJob.tenderId ?? 'tender-1'}/generations/${primaryJob.id}`}>
                    <PrimaryButton>{t('home.openDashboard')}</PrimaryButton>
                  </Link>
                </div>
                <ul className="mt-3 m-0 list-none space-y-1 p-0">
                  {jobs.data
                    .filter((job) => job.id !== primaryJob.id)
                    .map((job) => (
                      <li key={job.id}>
                        <Link to={`${base}/tenders/${job.tenderId ?? 'tender-1'}/generations/${job.id}`} className="text-sm text-aura-primary no-underline">
                          {job.title}
                        </Link>
                      </li>
                    ))}
                </ul>
              </>
            ) : (
              <NotFound>{t('home.noJobs')}</NotFound>
            )
          ) : (
            <LoadState failed={jobs.failed} retry={jobs.retry} />
          )}
        </Panel>

        <Panel title={t('home.approval')} actions={approval.data ? <EvidenceTierBadge tier={approval.data.evidenceTier} /> : undefined}>
          {approval.data ? (
            <>
              <p className="m-0 text-sm font-medium text-aura-text">{approval.data.deliverableName}</p>
              <p className="mt-2 text-xs text-aura-muted">
                {t('home.claims', { claims: approval.data.supportedClaims, comments: approval.data.openComments })}
                {approval.data.signed ? t('home.signed') : ''}
              </p>
              <div className="mt-3">
                <Link to={`${base}/approve/${approval.data.id}`}>
                  <PrimaryButton>{t('home.openApproval')}</PrimaryButton>
                </Link>
              </div>
            </>
          ) : approval.data === null ? (
            <NotFound>{t('approve.notFound')}</NotFound>
          ) : (
            <LoadState failed={approval.failed} retry={approval.retry} />
          )}
        </Panel>
      </div>
    </div>
  )
}
