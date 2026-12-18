// SourceCard (one chunk) and SourceList (a ranked set): LLM spec §7.3, §7.4. Plain components with no data
// fetching, so C9b, the Ask AI drawer and later C18 reuse them. Provenance is for people: never a bare chunk id.
import { useState } from 'react'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { RetrievalSet, SourceChunk } from '../../../domain/entities/sources'
import { APP_ID } from '../../../shared/constants/app'
import { useWorkspaceRoot } from '../../features/useWorkspaceRoot'
import { MessageBanner, SecondaryButton } from './ui'

const TAG = 'rounded-full border border-aura-border px-2 py-0.5 text-[11px] text-aura-muted'

type CardProps = {
  /** Absent when the chunk is not in the set: the card says so instead of failing silently. */
  chunk?: SourceChunk
  /** Opened from a `miscited` claim. */
  corrected?: boolean
  compact?: boolean
  highlighted?: boolean
  /** Known tender: offers "Open in documents" (mfe-tender's C4). */
  tenderId?: string
}

export function SourceCard({ chunk, corrected, compact, highlighted, tenderId }: CardProps) {
  const t = useT(APP_ID)
  const root = useWorkspaceRoot()
  const box = `rounded-lg border p-3 text-sm ${highlighted ? 'border-aura-primary bg-aura-primary-soft' : 'border-aura-border'}`
  if (!chunk) {
    return (
      <article className={box} data-testid="source-card">
        <p className="m-0 text-aura-muted">{t('sources.unavailable')}</p>
      </article>
    )
  }
  const where = [chunk.headingPath, chunk.clauseRef ? t('sources.clause', { ref: chunk.clauseRef }) : undefined].filter(Boolean).join(' · ')
  const canOpen = Boolean(tenderId && chunk.documentId && !chunk.purged)
  return (
    <article className={box} data-testid="source-card" data-chunk-id={chunk.chunkId} aria-current={highlighted ? 'true' : undefined}>
      <p className="m-0 font-semibold text-aura-text">
        {chunk.documentTitle}
        {chunk.documentVersion !== undefined ? ` · ${t('sources.version', { n: chunk.documentVersion })}` : ''}
      </p>
      {where ? <p className="m-0 mt-0.5 text-xs text-aura-muted">{where}</p> : null}
      {chunk.purged ? (
        <p className="m-0 mt-2 text-aura-muted">{t('sources.purged')}</p>
      ) : (
        <p className={`m-0 mt-2 whitespace-pre-wrap leading-6 ${compact ? 'line-clamp-3' : ''}`}>{chunk.excerpt}</p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {corrected ? <span className={TAG}>{t('sources.corrected')}</span> : null}
        {chunk.excerptIsTranslation ? <span className={TAG}>{t('sources.translated')}</span> : null}
        {chunk.documentRole ? <span className={TAG}>{chunk.documentRole}</span> : null}
        {chunk.collectionWeight !== undefined && chunk.collectionWeight < 1 ? <span className={TAG}>{t('sources.weightedLower')}</span> : null}
      </div>
      {canOpen ? (
        <div className="mt-2">
          <SecondaryButton
            onClick={() =>
              navigate('tenders', `${root}/tenders/${tenderId}/documents?doc=${chunk.documentId}${chunk.documentVersion !== undefined ? `&version=${chunk.documentVersion}` : ''}`)
            }
          >
            {t('sources.openDocument')}
          </SecondaryButton>
        </div>
      ) : null}
    </article>
  )
}

type ListProps = { set: RetrievalSet; highlightChunkId?: string }

export function SourceList({ set, highlightChunkId }: ListProps) {
  const t = useT(APP_ID)
  const [role, setRole] = useState('')
  const [weight, setWeight] = useState<'' | 'lower'>('')
  const roles = [...new Set(set.chunks.map((c) => c.documentRole).filter((r): r is string => Boolean(r)))]
  const shown = set.chunks.filter(
    (c) => (!role || c.documentRole === role) && (weight !== 'lower' || (c.collectionWeight !== undefined && c.collectionWeight < 1)),
  )
  const v = set.verdict
  return (
    <div className="space-y-3">
      <p className="m-0 text-sm">
        {v.kind === 'sufficient'
          ? t('sources.verdict.sufficient')
          : v.kind === 'insufficient'
            ? t('sources.verdict.insufficient', { reason: v.reason ?? '—' })
            : t('sources.verdict.failed', { reason: v.reason ?? '—' })}
      </p>
      {v.valuesProvisional || v.degradationMarkers.length > 0 ? <MessageBanner tone="warning">{t('sources.quality')}</MessageBanner> : null}
      {set.clamped ? <MessageBanner tone="warning">{t('sources.clamped')}</MessageBanner> : null}
      {set.chunks.length === 0 ? (
        <p className="m-0 text-sm text-aura-muted">{t('sources.empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              {t('sources.filter.role')}
              <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-md border border-aura-border px-1.5 py-1">
                <option value="">{t('sources.filter.all')}</option>
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              {t('sources.filter.collection')}
              <select value={weight} onChange={(e) => setWeight(e.target.value as '' | 'lower')} className="rounded-md border border-aura-border px-1.5 py-1">
                <option value="">{t('sources.filter.all')}</option>
                <option value="lower">{t('sources.weightedLower')}</option>
              </select>
            </label>
          </div>
          <ol className="m-0 list-none space-y-2 p-0">
            {shown.map((c) => (
              <li key={c.chunkId} id={`chunk-${c.chunkId}`}>
                <SourceCard chunk={c} compact highlighted={c.chunkId === highlightChunkId} tenderId={set.tenderId} />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
