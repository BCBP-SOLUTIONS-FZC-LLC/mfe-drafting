// C9c pieces: one row of the version list, the evidence of one version (A-3) and its stored text (A-9) with the
// diff against the section version before. Text is never inserted anywhere from here: the page only reads.
import { useState } from 'react'
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { ArtefactSection, VersionDetail, VersionSection, VersionSummary } from '../../../domain/entities/artefact'
import type { SourceChunk } from '../../../domain/entities/sources'
import { locateSectionText, storedRef } from '../../../application/use-cases/versionText'
import { diffWords, hasChanges, splitMarkers, type DiffSegment } from '../../../domain/rules/textDiff'
import { claimsFraction } from '../../../domain/rules/evidence'
import { APP_ID } from '../../../shared/constants/app'
import { useDependencies } from '../../dependencies'
import { useAsync } from '../../features/useAsync'
import { CompletenessLine, EligibilityNotice, EvidenceBadge, QualityNotice } from './Evidence'
import { ProblemNotice } from './ProblemNotice'
import { SourcePanel } from './SourcePanel'
import { SecondaryButton } from './ui'

const when = (iso?: string) => (iso ? formatDate(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' }) : '')

/** The instruction behind a regeneration (LLM-UX-12): A-2 does not carry it, so A-3 (immutable, kept) is asked. */
function RowInstruction({ artefactId, versionNo }: { artefactId: string; versionNo: number }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const loaded = useAsync('version', () => stored.getVersion(artefactId, versionNo), `${artefactId}|${versionNo}`)
  return loaded.data?.instruction ? <p className="m-0 text-xs text-aura-muted">{t('versions.instruction', { text: loaded.data.instruction })}</p> : null
}

export function VersionRow({
  artefactId,
  v,
  author,
  selected,
  onSelect,
}: {
  artefactId: string
  v: VersionSummary
  /** The artefact's creator, by display name; undefined while unknown. */
  author?: string
  selected: boolean
  onSelect: () => void
}) {
  const t = useT(APP_ID)
  return (
    <li className={`space-y-1.5 rounded-lg border p-3 text-sm ${selected ? 'border-aura-primary bg-aura-primary-soft' : 'border-aura-border'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 font-semibold">
          {t('versions.version', { n: v.versionNo })} · {t(`versions.origin.${v.origin}`)}
        </p>
        <EvidenceBadge tier={v.evidenceTier} />
      </div>
      <p className="m-0 text-xs text-aura-muted">
        {when(v.createdAt)} · {author ? t('versions.madeBy', { name: author }) : t('versions.madeByUnknown')}
      </p>
      <CompletenessLine verdict={v.completeness} />
      {v.supersededBySectionEdit ? <p className="m-0 text-xs text-amber-800">{t('versions.changedSince')}</p> : null}
      {v.origin === 'regeneration' ? <RowInstruction artefactId={artefactId} versionNo={v.versionNo} /> : null}
      <SecondaryButton aria-pressed={selected} aria-label={t('versions.view', { n: v.versionNo })} onClick={onSelect}>
        {t('versions.view', { n: v.versionNo })}
      </SecondaryButton>
    </li>
  )
}

function Fraction({ g }: { g: NonNullable<VersionSection['groundedness']> }) {
  const t = useT(APP_ID)
  const f = claimsFraction(g)
  return (
    <div className="text-xs">
      <p className="m-0 text-aura-muted">{t('evidence.fraction', { supported: f.supported, total: f.total })}</p>
      <p className="m-0 text-aura-muted">
        {[`${g.unsupported} unsupported`, `${g.miscited} miscited`, `${g.gaps} gaps`].join(' · ')}
      </p>
    </div>
  )
}

/** "Built on" names: titles from the section's retrieval set when it is readable, else "Document v2 (doc-1)". */
function useDocumentTitles(setId: string | undefined): readonly SourceChunk[] {
  const { sources } = useDependencies()
  const loaded = useAsync('source-set', setId ? () => sources.get(setId) : undefined, `${setId}`)
  return loaded.data?.chunks ?? []
}

function BuiltOn({ section }: { section: VersionSection }) {
  const t = useT(APP_ID)
  const chunks = useDocumentTitles(section.retrievalSetId)
  const docs = section.groundedness?.citedDocumentVersions ?? []
  if (docs.length === 0) return null
  const names = docs.map((d) => {
    const title = chunks.find((c) => c.documentId === d.documentId && c.documentVersion === d.documentVersion)?.documentTitle
    return title
      ? `${title} · ${t('versions.document', { n: d.documentVersion })}`
      : t('versions.documentUntitled', { n: d.documentVersion, id: d.documentId.slice(0, 8) })
  })
  return <p className="m-0 text-xs text-aura-muted">{t('versions.builtOn', { documents: names.join(', ') })}</p>
}

function DiffText({ parts, tag, citationMap, onMarker }: { parts: DiffSegment[]; tag: 'ins' | 'del'; citationMap?: Readonly<Record<string, string>>; onMarker?: (marker: string) => void }) {
  const t = useT(APP_ID)
  const Mark = tag
  return (
    <p className="m-0 whitespace-pre-wrap text-sm leading-6">
      {parts.map((seg, i) => {
        const inner = splitMarkers(seg.text).map((p, j) =>
          // A marker is a button only when A-3's map names its chunk; otherwise it stays plain text.
          p.marker && onMarker && citationMap?.[p.marker] ? (
            <button
              key={j}
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 align-super text-[11px] text-aura-primary underline"
              aria-label={t('sources.openMarker', { marker: p.marker })}
              onClick={() => onMarker(p.marker!)}
            >
              {p.text}
            </button>
          ) : (
            p.text
          ),
        )
        return seg.changed ? (
          <Mark key={i} className={tag === 'ins' ? 'bg-emerald-100 no-underline dark:bg-emerald-900/40' : 'bg-red-100 dark:bg-red-900/40'} title={t(tag === 'ins' ? 'versions.added' : 'versions.removed')}>
            {inner}
          </Mark>
        ) : (
          <span key={i}>{inner}</span>
        )
      })}
    </p>
  )
}

/** A-9 text of one version, with the earlier version beside it. `section` is the A-4 item that names its ref. */
function StoredText({ artefactId, section, sectionVersionId, evidence }: { artefactId: string; section?: ArtefactSection; sectionVersionId?: string; evidence?: VersionSection }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const [open, setOpen] = useState<string | undefined>()
  const canRead = section?.sectionVersionNo !== undefined
  const loaded = useAsync(
    'section-text',
    canRead ? () => locateSectionText(stored, artefactId, storedRef(section!), section!.sectionVersionNo!, sectionVersionId) : undefined,
    `${artefactId}|${section?.sectionId}|${section?.sectionVersionNo}|${sectionVersionId}`,
  )
  if (loaded.error !== undefined) return <ProblemNotice error={loaded.error} context={{ op: 'read' }} onRetry={loaded.reload} />
  if (!canRead || (loaded.data === undefined && !loaded.loading)) return <p className="m-0 text-sm text-aura-muted">{t('versions.textUnavailable')}</p>
  if (!loaded.data) return <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p>
  const { current, prior, sectionVersionNo } = loaded.data
  const diff = prior ? diffWords(prior.content, current.content) : undefined
  const map = evidence?.citationMap
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1" aria-label={t('versions.priorVersion')} role="group">
          <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('versions.priorVersion')}</p>
          {diff ? <DiffText parts={diff.before} tag="del" /> : <p className="m-0 text-sm text-aura-muted">{t('versions.noEarlier')}</p>}
        </div>
        <div className="space-y-1" aria-label={t('versions.thisVersion')} role="group">
          <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('versions.thisVersion')}</p>
          <DiffText parts={diff ? diff.after : [{ text: current.content, changed: false }]} tag="ins" citationMap={map} onMarker={setOpen} />
        </div>
      </div>
      {diff && !hasChanges(diff) ? <p className="m-0 text-xs text-aura-muted">{t('versions.noChanges')}</p> : null}
      {open ? (
        <SourcePanel
          key={`${sectionVersionNo}-${open}`}
          label={t('sources.markerLabel', { marker: open })}
          setId={evidence?.retrievalSetId ?? current.retrievalSetId}
          chunkIds={map?.[open] ? [map[open]!] : []}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  )
}

/** The evidence of one artefact version (A-3) and its text (A-9). `section` is the A-4 item for the route's ref. */
export function VersionEvidence({ artefactId, versionNo, section }: { artefactId: string; versionNo: number; section?: ArtefactSection }) {
  const t = useT(APP_ID)
  const { stored } = useDependencies()
  const loaded = useAsync('version', () => stored.getVersion(artefactId, versionNo), `${artefactId}|${versionNo}`)
  if (loaded.error !== undefined) return <ProblemNotice error={loaded.error} context={{ op: 'read' }} onRetry={loaded.reload} />
  const d: VersionDetail | undefined = loaded.data
  if (!d) return <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p>
  // The section of this version: by ref, else the only one (a drafted Section is one section of one artefact).
  const evidence = d.sections.find((s) => section?.sectionRef !== undefined && s.sectionRef === section.sectionRef) ?? d.sections[0]
  const rows: [string, string | undefined][] = [
    [t('versions.modelProfile'), d.modelProfileId],
    [t('versions.promptHash'), d.promptHash],
    [t('versions.domainProfile'), d.domainProfileVersion],
    [t('versions.languagePack'), d.languagePackVersion],
  ]
  return (
    <div className="space-y-3" aria-label={t('versions.detail', { n: d.versionNo })} role="region">
      <div className="flex flex-wrap items-center gap-2">
        <EvidenceBadge tier={evidence?.evidenceTier ?? d.evidenceTier} groundedness={evidence?.groundedness} />
        <span className="text-xs text-aura-muted">{t(`versions.origin.${d.origin}`)}</span>
      </div>
      {d.instruction ? <p className="m-0 text-sm">{t('versions.instruction', { text: d.instruction })}</p> : null}
      <QualityNotice markers={d.degradationMarkers} />
      <EligibilityNotice clamped={d.eligibility.clamped} clampReason={d.eligibility.clampReason} />
      <div className="space-y-1">
        <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('versions.groundedness')}</p>
        {evidence?.groundedness ? <Fraction g={evidence.groundedness} /> : <p className="m-0 text-xs text-aura-muted">{t('versions.noGroundedness')}</p>}
      </div>
      <div className="space-y-1">
        <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('versions.completeness')}</p>
        <CompletenessLine verdict={evidence?.completeness ?? d.completeness} missedItems={evidence?.completenessDetail?.missedItems} />
      </div>
      {evidence ? <BuiltOn section={evidence} /> : null}
      <details className="text-xs text-aura-muted">
        <summary className="cursor-pointer">{t('versions.details')}</summary>
        <dl className="m-0 mt-2 grid gap-1">
          {rows.map(([k, v]) =>
            v === undefined ? null : (
              <div key={k} className="flex justify-between gap-3">
                <dt>{k}</dt>
                <dd className="m-0 break-all">{v}</dd>
              </div>
            ),
          )}
        </dl>
      </details>
      <div className="space-y-2">
        <p className="m-0 text-xs font-semibold uppercase text-aura-muted">{t('versions.text')}</p>
        <StoredText artefactId={artefactId} section={section} sectionVersionId={evidence?.sectionVersionId} evidence={evidence} />
      </div>
    </div>
  )
}
