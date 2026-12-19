// The evidence components every AI surface shares (LLM spec §7: 7.1 badge, 7.2 quality notice, eligibility
// notice, completeness line, refusal card). Built here and exported so mfe-tender can adopt them later.
import { useState, type ReactNode } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { CompletenessVerdict } from '../../../domain/entities/artefact'
import type { DegradationMarker, EvidenceTier } from '../../../domain/entities/generation'
import { claimsFraction, COMPLETENESS_KEYS, fallbackKey } from '../../../domain/rules/evidence'
import { APP_ID } from '../../../shared/constants/app'
import { EvidenceTierBadge } from './ui'

type Groundedness = { supported: number; unsupported: number; miscited: number; gaps: number }

/**
 * The badge, first on every AI result (LLM-UX-1). With `groundedness` it opens a popover with the fraction
 * ("11 of 12 claims supported"), never a percentage. The text label is always present.
 */
export function EvidenceBadge({ tier, groundedness }: { tier: EvidenceTier; groundedness?: Groundedness }) {
  const t = useT(APP_ID)
  const [open, setOpen] = useState(false)
  if (!groundedness || tier === 'NOT_COMPUTED') return <EvidenceTierBadge tier={tier} />
  const f = claimsFraction(groundedness)
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-expanded={open}
        aria-label={t('evidence.details', { tier: t(`tier.${tier}`) })}
        className="cursor-pointer border-0 bg-transparent p-0"
        onClick={() => setOpen((v) => !v)}
      >
        <EvidenceTierBadge tier={tier} />
      </button>
      {open ? (
        <span role="status" className="absolute start-0 top-full z-10 mt-1 whitespace-nowrap rounded-md border border-aura-border bg-aura-surface px-3 py-2 text-xs shadow-dash">
          {t('evidence.fraction', { supported: f.supported, total: f.total })}
        </span>
      ) : null}
    </span>
  )
}

/** "Ran with reduced quality" with one detail line per marker (spec §2.3). Nothing when there are no markers. */
export function QualityNotice({ markers }: { markers: readonly DegradationMarker[] }) {
  const t = useT(APP_ID)
  if (markers.length === 0) return null
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-aura-border dark:bg-aura-accent-amber-soft dark:text-aura-text">
      <p className="m-0 font-semibold">{t('quality.title')}</p>
      <ul className="m-0 mt-1 list-disc ps-4">
        {markers.map((m, i) => (
          <li key={`${m.stage}-${i}`} title={`${m.stage}: ${m.reason}`}>
            {t(fallbackKey(m))}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "Generated in assisted mode: {reason}" when a request for automation was clamped (spec §2.4). */
export function EligibilityNotice({ clamped, clampReason }: { clamped: boolean; clampReason?: string }) {
  const t = useT(APP_ID)
  if (!clamped) return null
  return <p className="m-0 text-xs text-aura-muted">{t('eligibility.clamped', { reason: clampReason ?? t('eligibility.noReason') })}</p>
}

export function CompletenessLine({ verdict, missedItems = [] }: { verdict: CompletenessVerdict; missedItems?: readonly string[] }) {
  const t = useT(APP_ID)
  return (
    <div className="text-xs">
      <p className="m-0 text-aura-muted">{t(COMPLETENESS_KEYS[verdict])}</p>
      {missedItems.length > 0 ? (
        <ul className="m-0 mt-1 list-disc ps-4">
          {missedItems.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * "There isn't enough in the sources": no text, no tier. `foundAction` is "See what was found" (C9b) and
 * `children` any further action such as "Rephrase".
 */
export function RefusalCard({ foundAction, children }: { foundAction?: ReactNode; children?: ReactNode }) {
  const t = useT(APP_ID)
  return (
    <div className="space-y-2 rounded-lg border border-aura-border bg-aura-hover px-3 py-3 text-sm">
      <p className="m-0 font-semibold">{t('refusal.title')}</p>
      <div className="flex flex-wrap gap-2">
        {foundAction}
        {children}
      </div>
    </div>
  )
}
