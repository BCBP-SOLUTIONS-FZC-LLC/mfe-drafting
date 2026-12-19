// The run's own vocabularies as chips: run status (§2.5) and section generation state. They are separate from
// Tender's review state and from the evidence tier (which is EvidenceBadge), and are never merged with either.
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { RunFailureReason, RunStatus, SectionState } from '../../../domain/entities/drafting'
import type { Run } from '../../../domain/entities/run'
import { gateWindowDays, knownFailureReason, statusKey } from '../../../domain/rules/run'
import { APP_ID } from '../../../shared/constants/app'

type T = (key: string, vars?: Record<string, string | number>) => string

/** The text of a failure reason (spec §2.5). `gate_expired` names the window when the outline's dates give one. */
export function failureText(t: T, reason: string | undefined, outline?: Run['outline']): string {
  const r: RunFailureReason = knownFailureReason(reason)
  if (r === 'gate_expired') {
    const days = gateWindowDays(outline?.readyAt, outline?.gateExpiresAt)
    return days === undefined ? t('run.failure.gate_expired.noWindow') : t('run.failure.gate_expired', { days })
  }
  return t(`run.failure.${r}`)
}

const RUN_TONE: Record<RunStatus, string> = {
  pending: 'border-gray-300 bg-gray-100 text-gray-700',
  outline_building: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  awaiting_outline_approval: 'border-amber-200 bg-amber-50 text-amber-800',
  generating: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  suspended: 'border-amber-200 bg-amber-50 text-amber-800',
  complete: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  failed: 'border-red-200 bg-red-50 text-red-700',
  cancelled: 'border-gray-300 bg-gray-100 text-gray-700',
}

/** The run status chip: the §2.5 label, with its numbers, expiry or reason filled in. */
export function RunStatusChip({ run }: { run: Run }) {
  const t = useT(APP_ID)
  let key = statusKey(run.status, run.failureReason)
  const values: Record<string, string | number> = { complete: run.progress.complete, total: run.progress.total }
  if (run.status === 'awaiting_outline_approval') {
    if (run.outline.gateExpiresAt) values.expires = formatDate(new Date(run.outline.gateExpiresAt), { dateStyle: 'medium', timeStyle: 'short' })
    else key = 'run.status.awaiting_outline_approval.noExpiry'
  }
  if (run.status === 'failed') values.reason = failureText(t, run.failureReason, run.outline)
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${RUN_TONE[run.status]}`}>{t(key, values)}</span>
  )
}

const SECTION_TONE: Record<SectionState, string> = {
  pending: 'border-gray-300 bg-gray-100 text-gray-700',
  generating: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  complete: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  gap: 'border-amber-200 bg-amber-50 text-amber-800',
  failed: 'border-red-200 bg-red-50 text-red-700',
}

/** A section's generation state: pending, generating, complete, gap or failed. */
export function SectionStateChip({ state }: { state: SectionState }) {
  const t = useT(APP_ID)
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${SECTION_TONE[state]}`}>{t(`run.sectionState.${state}`)}</span>
}
