// The sources behind a citation marker or a claim, opened inside the Ask AI drawer: loads the retrieval set
// once (cached) and shows each chunk as a SourceCard. A chunk that is missing, purged or unreadable shows its
// own state; nothing fails silently.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { RetrievalSet } from '../../../domain/entities/sources'
import { APP_ID } from '../../../shared/constants/app'
import { useDependencies } from '../../dependencies'
import { SourceCard } from './Sources'
import { SecondaryButton } from './ui'

/** The message key for a failed R-5 read: expired, access check down, or anything else. */
export function sourceErrorKey(err: unknown): string {
  const code = err instanceof ProblemError ? err.errorCode : undefined
  return code === 'RETRIEVAL_SET_NOT_FOUND'
    ? 'sources.expired'
    : code === 'SCOPE_STORE_UNAVAILABLE'
      ? 'sources.scopeUnavailable'
      : 'sources.loadFailed'
}

type Props = {
  label: string
  setId?: string
  /** The chunks to show. Empty means the marker or claim has no source in the map: one "not available" card. */
  chunkIds: readonly string[]
  corrected?: boolean
  onClose: () => void
}

export function SourcePanel({ label, setId, chunkIds, corrected, onClose }: Props) {
  const t = useT(APP_ID)
  const { sources } = useDependencies()
  const [loaded, setLoaded] = useState<{ id: string; set?: RetrievalSet; error?: unknown } | undefined>()

  useEffect(() => {
    if (!setId) return
    let current = true
    sources.get(setId).then(
      (set) => current && setLoaded({ id: setId, set }),
      (error: unknown) => current && setLoaded({ id: setId, error }),
    )
    return () => {
      current = false
    }
  }, [sources, setId])

  const ready = setId ? (loaded?.id === setId ? loaded : undefined) : undefined
  const ids = chunkIds.length > 0 ? chunkIds : [undefined]
  return (
    <section className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm dark:border-aura-border dark:bg-aura-primary-soft" aria-label={label}>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{label}</p>
        <SecondaryButton onClick={onClose}>{t('common.close')}</SecondaryButton>
      </div>
      {!setId ? (
        <SourceCard />
      ) : !ready ? (
        <p className="m-0 text-aura-muted">{t('common.loading')}</p>
      ) : ready.error ? (
        <p className="m-0 text-aura-muted" role="alert">{t(sourceErrorKey(ready.error))}</p>
      ) : (
        <>
          {ids.map((id, i) => (
            <SourceCard
              key={id ?? `missing-${i}`}
              chunk={id ? ready.set!.chunks.find((c) => c.chunkId === id) : undefined}
              corrected={corrected}
              tenderId={ready.set!.tenderId}
              compact
            />
          ))}
          <Link
            to={`/drafting/sources/${encodeURIComponent(setId)}${chunkIds[0] ? `?chunk=${encodeURIComponent(chunkIds[0])}` : ''}`}
            className="text-xs text-aura-primary no-underline"
          >
            {t('sources.seeAll')}
          </Link>
        </>
      )}
    </section>
  )
}
