// C11a: the human gate. The ordered outline [{ref, type}] with Tender's section-type labels, its version, when it
// became ready and a countdown to the gate. A person may reorder, remove and add a type from the Deliverable's
// skeleton (entries keep their ref), then submit the edit (W-4) or approve (W-3) the version shown.
import { useState } from 'react'
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { OutlineSection } from '../../../domain/entities/drafting'
import type { RunOutline } from '../../../domain/entities/run'
import { addEntry, gateCountdown, moveEntry, OUTLINE_MAX, removeEntry, sameOutline, typeLabel } from '../../../domain/rules/run'
import { APP_ID } from '../../../shared/constants/app'
import { MessageBanner, PrimaryButton, SecondaryButton } from './ui'

type Props = {
  outline: RunOutline
  /** The version the person is looking at: what W-3 and W-4 send. */
  version: number
  labels: Readonly<Record<string, string>>
  skeleton: readonly string[]
  /** False in a read-only workspace or without `use:ai-drafting`: every control is disabled. */
  canEdit: boolean
  busy: boolean
  now: number
  onApprove: (version: number) => void
  onSubmit: (version: number, sections: readonly OutlineSection[]) => void
}

const when = (iso: string) => formatDate(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' })

export function OutlineEditor({ outline, version, labels, skeleton, canEdit, busy, now, onApprove, onSubmit }: Props) {
  const t = useT(APP_ID)
  const [draft, setDraft] = useState<readonly OutlineSection[]>(outline.sections)
  const [toAdd, setToAdd] = useState('')
  const dirty = !sameOutline(draft, outline.sections)
  const addable = skeleton.filter((type) => !draft.some((e) => e.type === type))
  const off = !canEdit || busy
  const left = outline.gateExpiresAt ? gateCountdown(outline.gateExpiresAt, now) : undefined

  return (
    <div className="space-y-3">
      <p className="m-0 text-xs text-aura-muted">
        {t('run.outline.version', { n: version })}
        {outline.readyAt ? ` · ${t('run.outline.readyAt', { date: when(outline.readyAt) })}` : ''}
        {outline.gateExpiresAt ? ` · ${t('run.outline.expires', { date: when(outline.gateExpiresAt) })}` : ''}
      </p>
      {left ? (
        <p className={`m-0 text-xs font-semibold ${left.expired ? 'text-red-700' : 'text-amber-800'}`}>
          {left.expired ? t('run.outline.expired') : t('run.outline.left', { days: left.days, hours: left.hours, minutes: left.minutes })}
        </p>
      ) : null}

      {draft.length === 0 ? (
        <p className="m-0 text-sm text-aura-muted">{t('run.outline.empty')}</p>
      ) : (
        <ol aria-label={t('run.outline.entries')} className="m-0 list-decimal space-y-2 ps-6 text-sm">
          {draft.map((entry, i) => {
            const label = typeLabel(labels, entry.type)
            return (
              <li key={entry.ref}>
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span>{label}</span>
                  <span className="flex gap-1">
                    <SecondaryButton aria-label={t('run.outline.moveUp', { label })} disabled={off || i === 0} onClick={() => setDraft(moveEntry(draft, i, -1))}>
                      ↑
                    </SecondaryButton>
                    <SecondaryButton aria-label={t('run.outline.moveDown', { label })} disabled={off || i === draft.length - 1} onClick={() => setDraft(moveEntry(draft, i, 1))}>
                      ↓
                    </SecondaryButton>
                    <SecondaryButton aria-label={t('run.outline.remove', { label })} disabled={off} onClick={() => setDraft(removeEntry(draft, entry.ref))}>
                      ✕
                    </SecondaryButton>
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      {addable.length === 0 ? (
        <p className="m-0 text-xs text-aura-muted">{t('run.outline.noneToAdd')}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm" htmlFor="run-outline-add">
            {t('run.outline.add')}
          </label>
          <select id="run-outline-add" value={toAdd} disabled={off} onChange={(e) => setToAdd(e.target.value)} className="rounded-md border border-aura-border px-2 py-1.5 text-sm">
            <option value="">{t('run.outline.addPlaceholder')}</option>
            {addable.map((type) => (
              <option key={type} value={type}>
                {typeLabel(labels, type)}
              </option>
            ))}
          </select>
          <SecondaryButton
            disabled={off || !toAdd || draft.length >= OUTLINE_MAX}
            onClick={() => {
              setDraft(addEntry(draft, toAdd))
              setToAdd('')
            }}
          >
            {t('run.outline.addButton')}
          </SecondaryButton>
        </div>
      )}
      {draft.length >= OUTLINE_MAX ? <p className="m-0 text-xs text-aura-muted">{t('run.outline.max')}</p> : null}

      <div className="flex flex-wrap gap-2">
        <PrimaryButton disabled={off || dirty} onClick={() => onApprove(version)}>
          {t('run.outline.approve')}
        </PrimaryButton>
        <SecondaryButton disabled={off || !dirty || draft.length === 0} onClick={() => onSubmit(version, draft)}>
          {t('run.outline.submit')}
        </SecondaryButton>
        {dirty ? (
          <SecondaryButton disabled={busy} onClick={() => setDraft(outline.sections)}>
            {t('run.outline.reset')}
          </SecondaryButton>
        ) : null}
      </div>
      {dirty ? <MessageBanner tone="info">{t('run.outline.saveFirst')}</MessageBanner> : null}
    </div>
  )
}
