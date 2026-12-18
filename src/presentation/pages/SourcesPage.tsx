import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useEffect } from 'react'
import { APP_ID } from '../../shared/constants/app'
import { LoadState, NotFound } from '../components/drafting/LoadState'
import { sourceErrorKey } from '../components/drafting/SourcePanel'
import { SourceList } from '../components/drafting/Sources'
import { MessageBanner, PageHeader, Panel } from '../components/drafting/ui'
import { useDependencies } from '../dependencies'
import { useLoadable } from '../features/useLoadable'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'

/** C9b: "why these sources" for one retrieval set (spec §5.8, §6). Reads R-5 afresh each time it opens. */
export default function SourcesPage() {
  useRouteTemplate('/t/:slug/drafting/sources/:retrievalSetId')
  const t = useT(APP_ID)
  const { sources, telemetry } = useDependencies()
  const { retrievalSetId = '' } = useParams()
  const [query] = useSearchParams()
  const chunk = query.get('chunk') ?? undefined
  const loaded = useLoadable('sources', async () => {
    try {
      return await sources.refresh(retrievalSetId)
    } catch (err) {
      // An expired set or a closed access check is an answer, not a fault.
      if (err instanceof ProblemError && (err.status === 404 || err.status === 503)) return { problem: err }
      throw err
    }
  }, [retrievalSetId], telemetry)
  const data = loaded.data
  const set = data && 'chunks' in data ? data : undefined

  useEffect(() => {
    if (set && chunk) document.getElementById(`chunk-${chunk}`)?.scrollIntoView?.({ block: 'center' })
  }, [set, chunk])

  let body
  if (!data) body = <LoadState failed={loaded.failed} retry={loaded.retry} />
  else if (!set) body = <NotFound>{t(sourceErrorKey((data as { problem: ProblemError }).problem))}</NotFound>
  else
    body = (
      <>
        {set.tenderId ? <p className="m-0 text-xs text-aura-muted">{t('sources.tender', { id: set.tenderId })}</p> : null}
        <SourceList set={set} highlightChunkId={chunk} />
        <details className="text-xs text-aura-muted">
          <summary className="cursor-pointer">{t('sources.details')}</summary>
          <dl className="m-0 mt-2 grid gap-1">
            {Object.entries(set.details).map(([k, v]) => (v === undefined ? null : (
              <div key={k} className="flex justify-between gap-3"><dt>{k}</dt><dd className="m-0">{String(v)}</dd></div>
            )))}
          </dl>
        </details>
      </>
    )

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('app.title')}
        section={t('sources.title')}
        actions={<Link to="/drafting" className="text-sm text-aura-primary no-underline">{t('common.back')}</Link>}
      />
      {set?.purgedChunkIds.length ? <MessageBanner tone="warning">{t('sources.purgedNotice', { n: set.purgedChunkIds.length })}</MessageBanner> : null}
      <Panel title={t('sources.title')}>{body}</Panel>
    </div>
  )
}
