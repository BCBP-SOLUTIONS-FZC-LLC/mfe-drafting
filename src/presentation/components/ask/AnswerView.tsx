import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { VerdictFrame } from '../../../domain/entities/generation'
import type { RetrievalSet, SourceChunk } from '../../../domain/entities/sources'
import { citedChunkIds, numberCitations } from '../../../domain/rules/ask'
import { APP_ID } from '../../../shared/constants/app'
import { useDependencies } from '../../dependencies'
import { CompletenessLine, EligibilityNotice, EvidenceBadge, QualityNotice, RefusalCard } from '../drafting/Evidence'
import { SourcePanel } from '../drafting/SourcePanel'
import { PrimaryButton, SecondaryButton } from '../drafting/ui'

/** One finished answer: what the stream ended with, plus the question and the text it produced. */
export type AnswerRecord = {
  id: string
  question: string
  text: string
  verdict: VerdictFrame
}

const MARKER = /(\[c-\d+\])/g

type Translate = ReturnType<typeof useT>

/** The line a person reads for one source: document title, version and clause, never a bare chunk id. */
function sourceLine(t: Translate, n: number, chunk: SourceChunk | undefined) {
  if (!chunk) return `[${n}] ${t('ask.copy.missing')}`
  const parts = [
    chunk.documentTitle,
    chunk.documentVersion !== undefined ? t('sources.version', { n: chunk.documentVersion }) : '',
    chunk.clauseRef ? t('sources.clause', { ref: chunk.clauseRef }) : '',
  ].filter(Boolean)
  return `[${n}] ${parts.join(', ')}`
}

/** The text and numbered source list "Copy with citations" puts on the clipboard. */
export function copyText(t: Translate, record: AnswerRecord, set: RetrievalSet | undefined): string {
  const v = record.verdict
  const { text, order } = numberCitations(record.text, v.citationMap, citedChunkIds(v))
  if (order.length === 0) return text
  const lines = order.map((id, i) => sourceLine(t, i + 1, set?.chunks.find((c) => c.chunkId === id)))
  return `${text}\n\n${t('ask.copy.sources')}:\n${lines.join('\n')}`
}

/** `[c-NN]` markers: buttons after the verdict when R&G sent the map, plain text otherwise. */
function Marked({ text, map, onOpen }: { text: string; map?: Readonly<Record<string, string>>; onOpen: (marker: string) => void }) {
  const t = useT(APP_ID)
  if (!map) return <>{text}</>
  return (
    <>
      {text.split(MARKER).map((part, i) =>
        /^\[c-\d+\]$/.test(part) ? (
          <button
            key={i}
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 align-super text-[11px] text-aura-primary underline"
            aria-label={t('sources.openMarker', { marker: part.slice(1, -1) })}
            onClick={() => onOpen(part.slice(1, -1))}
          >
            {part}
          </button>
        ) : (
          part
        ),
      )}
    </>
  )
}

/** The refusal card for a verdict with `refusal`: no text, no tier. */
export function Refusal({ verdict, onRephrase }: { verdict: VerdictFrame; onRephrase: () => void }) {
  const t = useT(APP_ID)
  return (
    <RefusalCard
      foundAction={
        verdict.retrievalSetId ? (
          <Link
            to={`/drafting/sources/${encodeURIComponent(verdict.retrievalSetId)}`}
            className="inline-flex items-center rounded-md border border-aura-border px-3 py-1.5 text-sm text-aura-primary no-underline"
          >
            {t('ask.refusal.found')}
          </Link>
        ) : undefined
      }
    >
      <PrimaryButton onClick={onRephrase}>{t('ask.refusal.rephrase')}</PrimaryButton>
    </RefusalCard>
  )
}

type Props = {
  record: AnswerRecord
  /** A note above the text, such as "loading the text" for a replayed verdict (A-9). */
  textNote?: ReactNode
}

/**
 * A verified answer, badge first (LLM-UX-1): badge, text with clickable markers, source cards, completeness,
 * quality and eligibility notices, disclaimer, "Copy with citations". Nothing here inserts text anywhere.
 */
export function AnswerView({ record, textNote }: Props) {
  const t = useT(APP_ID)
  const { sources } = useDependencies()
  const v = record.verdict
  const ids = citedChunkIds(v)
  const [open, setOpen] = useState<{ label: string; ids: readonly string[] } | null>(
    ids.length > 0 ? { label: t('ask.sources.all'), ids } : null,
  )
  const [set, setSet] = useState<RetrievalSet | undefined>()
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')

  useEffect(() => {
    if (!v.retrievalSetId) return
    let current = true
    sources.get(v.retrievalSetId).then(
      (s) => current && setSet(s),
      () => undefined,
    )
    return () => {
      current = false
    }
  }, [sources, v.retrievalSetId])

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(copyText(t, record, set))
      setCopy('done')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <EvidenceBadge tier={v.evidenceTier} groundedness={v.groundedness} />
      <EligibilityNotice clamped={v.eligibility.clamped} clampReason={v.eligibility.clampReason} />
      <QualityNotice markers={v.degradationMarkers} />
      {textNote}
      {record.text ? (
        <p className="m-0 whitespace-pre-wrap leading-6">
          <Marked
            text={record.text}
            map={v.citationMap}
            onOpen={(marker) => setOpen({ label: t('sources.markerLabel', { marker }), ids: v.citationMap?.[marker] ? [v.citationMap[marker]] : [] })}
          />
        </p>
      ) : null}
      {v.disclaimerRef ? <p className="m-0 text-xs text-aura-muted">{t('askAi.disclaimer', { ref: v.disclaimerRef })}</p> : null}
      {open ? (
        <SourcePanel label={open.label} setId={v.retrievalSetId} chunkIds={open.ids} onClose={() => setOpen(null)} />
      ) : ids.length > 0 ? (
        <SecondaryButton onClick={() => setOpen({ label: t('ask.sources.all'), ids })}>{t('ask.sources.show')}</SecondaryButton>
      ) : null}
      <CompletenessLine verdict={v.completeness.verdict} missedItems={v.completeness.missedItems} />
      <div className="flex flex-wrap items-center gap-2">
        <SecondaryButton disabled={!record.text} onClick={() => void copyAll()}>
          {t('ask.copy')}
        </SecondaryButton>
        <span role="status" className="text-xs text-aura-muted">
          {copy === 'done' ? t('ask.copied') : copy === 'failed' ? t('ask.copyFailed') : ''}
        </span>
      </div>
    </div>
  )
}
