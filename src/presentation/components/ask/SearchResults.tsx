import { Link } from 'react-router-dom'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { SearchResult } from '../../../domain/entities/search'
import { APP_ID } from '../../../shared/constants/app'
import { QualityNotice } from '../drafting/Evidence'
import { SourceCard } from '../drafting/Sources'
import { SecondaryButton } from '../drafting/ui'

/** The reasons R&G gives when the scope holds nothing searchable; anything else with no chunks is "nothing matched". */
const NO_DOCUMENTS = /index|document/i

type Props = {
  result: SearchResult
  tenderId?: string
  onDiscardRefinement: () => void
  onTryDifferent: () => void
}

/** R-1's result: refinement line, degraded notice, then ranked excerpts like C9b, or the state that explains none. */
export function SearchResults({ result, tenderId, onDiscardRefinement, onTryDifferent }: Props) {
  const t = useT(APP_ID)
  const noDocuments = result.chunks.length === 0 && NO_DOCUMENTS.test(result.verdict.reason ?? '')
  const r = result.refinement
  const refined = r?.outcome === 'success' && r.refinedQuery ? r : undefined
  return (
    <div className="space-y-3">
      {refined ? (
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span>
            {t('ask.refined.prefix')} <strong>{refined.refinedQuery}</strong>
          </span>
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-aura-primary underline"
            onClick={onDiscardRefinement}
          >
            {t('ask.refined.discard')}
          </button>
        </p>
      ) : null}
      {result.degraded ? <QualityNotice markers={result.degradationMarkers} /> : null}
      {noDocuments ? (
        <p className="m-0 text-sm text-aura-muted">{t('ask.search.noDocuments')}</p>
      ) : (
        <>
          {result.chunks.length === 0 ? (
            <p className="m-0 text-sm text-aura-muted">{t('ask.search.empty')}</p>
          ) : (
            <>
              {result.verdict.kind === 'insufficient' ? <p className="m-0 text-sm font-medium">{t('ask.search.insufficient')}</p> : null}
              <h2 className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('ask.search.results')}</h2>
              <ol className="m-0 list-none space-y-2 p-0">
                {result.chunks.map((c) => (
                  <li key={c.chunkId}>
                    <SourceCard chunk={c} compact tenderId={tenderId} />
                  </li>
                ))}
              </ol>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {result.verdict.kind === 'insufficient' ? (
              <SecondaryButton onClick={onTryDifferent}>{t('ask.search.tryDifferent')}</SecondaryButton>
            ) : null}
            {result.retrievalSetId ? (
              <Link
                to={`/drafting/sources/${encodeURIComponent(result.retrievalSetId)}`}
                className="inline-flex items-center rounded-md border border-aura-border px-3 py-1.5 text-sm text-aura-primary no-underline"
              >
                {t('ask.search.found')}
              </Link>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}
