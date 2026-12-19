// C9c Generated versions and evidence: /drafting/tenders/:tenderId/sections/:sectionRef/versions (spec C9c).
// Read-only: versions (A-2), their evidence (A-3) and stored text (A-9). Tender owns which artefact a Section has.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { findSection, listAllSections } from '../../application/use-cases/versionText'
import type { VersionSummary } from '../../domain/entities/artefact'
import { APP_ID } from '../../shared/constants/app'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { ProblemNotice } from '../components/drafting/ProblemNotice'
import { PageHeader, Panel, SecondaryButton } from '../components/drafting/ui'
import { VersionEvidence, VersionRow } from '../components/drafting/Versions'
import { useDependencies } from '../dependencies'
import { useAsync } from '../features/useAsync'
import { useSectionByRef } from '../features/useDraftingData'
import { useRefetchOnFocus } from '../features/useRefetchOnFocus'
import { useUserNames } from '../features/useUserName'

const PAGE_SIZE = 20

/** A-2 pages, newest first, loaded as the user asks for more. A refetch reads everything shown so far again. */
function useVersionPages(artefactId: string) {
  const { stored } = useDependencies()
  const [items, setItems] = useState<readonly VersionSummary[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState<unknown>()
  const [loading, setLoading] = useState(true)
  const ctl = useRef<AbortController>(undefined)

  const fetchPage = useCallback(
    (offset: number, limit: number) => {
      ctl.current?.abort()
      const c = new AbortController()
      ctl.current = c
      stored.listVersions(artefactId, { signal: c.signal, offset, limit }).then(
        (page) => {
          if (c.signal.aborted) return
          setItems((old) => [...old.slice(0, offset), ...page.items])
          setTotal(page.total)
          setError(undefined)
          setLoading(false)
        },
        (err: unknown) => {
          if (c.signal.aborted) return
          setError(err)
          setLoading(false)
        },
      )
    },
    [stored, artefactId],
  )
  useEffect(() => {
    fetchPage(0, PAGE_SIZE)
    return () => ctl.current?.abort()
  }, [fetchPage])
  return {
    items,
    total,
    error,
    loading,
    loadMore: () => {
      setLoading(true)
      fetchPage(items.length, PAGE_SIZE)
    },
    refetch: () => fetchPage(0, Math.max(PAGE_SIZE, items.length)),
  }
}

export default function SectionVersionsPage() {
  const t = useT(APP_ID)
  const { tenderId = '', sectionRef = '' } = useParams()
  const section = useSectionByRef(tenderId, sectionRef)
  const record = section.data
  const artefactId = record?.aiProvenance?.artefactId

  const header = (
    <PageHeader
      title={t('app.title')}
      section={t('versions.title')}
      subtitle={record?.sectionName}
      actions={
        <Link to={`/drafting/tenders/${encodeURIComponent(tenderId)}/sections/${encodeURIComponent(sectionRef)}`} className="text-sm text-aura-primary no-underline">
          {t('versions.back')}
        </Link>
      }
    />
  )
  if (record === null) return <>{header}<NotFound>{t('versions.sectionNotFound')}</NotFound></>
  if (!record) return <>{header}<LoadState failed={section.failed} retry={section.retry} /></>
  if (!artefactId) return <>{header}<NotFound>{t('versions.noArtefact')}</NotFound></>
  return (
    <div className="space-y-4">
      {header}
      <Versions key={artefactId} artefactId={artefactId} sectionRef={record.tenderSectionRef} routeRef={sectionRef} />
    </div>
  )
}

function Versions({ artefactId, sectionRef, routeRef }: { artefactId: string; sectionRef: string; routeRef: string }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const artefact = useAsync('artefact', (signal) => stored.get(artefactId, { signal }), artefactId, 'versions')
  const sections = useAsync('artefact-sections', (signal) => listAllSections(stored, artefactId, signal), artefactId)
  const versions = useVersionPages(artefactId)
  const [picked, setPicked] = useState<number | undefined>()
  const name = useUserNames([artefact.data?.createdBy])

  // A-1 to A-4 are read again when the tab regains focus after a minute.
  useRefetchOnFocus(() => {
    artefact.reload()
    sections.reload()
    versions.refetch()
  })

  const error = versions.error ?? artefact.error
  if (error !== undefined && versions.items.length === 0) {
    return (
      <Panel>
        <ProblemNotice error={error} context={{ op: 'read' }} onRetry={() => { artefact.reload(); versions.refetch() }} />
      </Panel>
    )
  }
  if (versions.items.length === 0) {
    return <Panel>{versions.loading ? <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p> : <p className="m-0 text-sm text-aura-muted">{t('versions.empty')}</p>}</Panel>
  }
  const selected = picked ?? versions.items[0]!.versionNo
  const item = sections.data ? (findSection(sections.data, sectionRef) ?? findSection(sections.data, routeRef)) : undefined
  return (
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      <Panel title={t('versions.list')}>
        <ol className="m-0 list-none space-y-2 p-0">
          {versions.items.map((v) => (
            <VersionRow key={v.id} artefactId={artefactId} v={v} author={name(artefact.data?.createdBy)} selected={v.versionNo === selected} onSelect={() => setPicked(v.versionNo)} />
          ))}
        </ol>
        {versions.items.length < versions.total ? (
          <div className="mt-3">
            <SecondaryButton disabled={versions.loading} onClick={versions.loadMore}>{t('versions.loadMore')}</SecondaryButton>
          </div>
        ) : null}
      </Panel>
      <Panel title={t('versions.detail', { n: selected })}>
        {sections.data || sections.error !== undefined ? (
          <VersionEvidence key={selected} artefactId={artefactId} versionNo={selected} section={item} />
        ) : (
          <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p>
        )}
      </Panel>
    </div>
  )
}
