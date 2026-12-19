// Pure rules for the generation run screens (LLM spec §2.5, C11, C11a). No text here: keys and numbers only.
import type { OutlineSection, RunFailureReason, RunStatus } from '../entities/drafting'
import { RUN_FAILURE_REASONS } from '../entities/drafting'
import type { Run, RunProgress } from '../entities/run'

export const POLL_FAST_MS = 5_000
export const POLL_SLOW_MS = 30_000

const TERMINAL: readonly RunStatus[] = ['complete', 'failed', 'cancelled']
export const isTerminalStatus = (s: RunStatus): boolean => TERMINAL.includes(s)

/**
 * When to read W-2 next, or null for "not on a timer". Every 5 s while the run is pending, building its outline
 * or generating, and only while the page is visible; every 30 s while it waits on a person (outline gate) or on
 * quota; never once it ended. A failed read (the engine is down) slows every live status to 30 s.
 */
export function pollIntervalMs(status: RunStatus, o: { visible: boolean; backedOff: boolean }): number | null {
  if (isTerminalStatus(status)) return null
  if (status === 'awaiting_outline_approval' || status === 'suspended') return POLL_SLOW_MS
  if (!o.visible) return null
  return o.backedOff ? POLL_SLOW_MS : POLL_FAST_MS
}

/** The i18n key of the status chip. A suspended run reads by its reason; any other reason is plain "Paused". */
export function statusKey(status: RunStatus, failureReason?: RunFailureReason): string {
  if (status === 'suspended') {
    return failureReason === 'quota_exhausted' || failureReason === 'tenant_suspended' ? `run.status.suspended.${failureReason}` : 'run.status.suspended'
  }
  return `run.status.${status}`
}

/** A reason this build does not know reads as "Something went wrong", never as a blank. */
export const knownFailureReason = (r: string | undefined): RunFailureReason =>
  RUN_FAILURE_REASONS.find((x) => x === r) ?? 'internal'

/** Whole days between the outline becoming ready and its gate closing, for "wasn't approved within {n} days". */
export function gateWindowDays(readyAt?: string, gateExpiresAt?: string): number | undefined {
  if (!readyAt || !gateExpiresAt) return undefined
  const ms = Date.parse(gateExpiresAt) - Date.parse(readyAt)
  return Number.isFinite(ms) && ms > 0 ? Math.max(1, Math.round(ms / 86_400_000)) : undefined
}

/** Time left at the approval gate. `expired` once the moment has passed or cannot be read. */
export function gateCountdown(gateExpiresAt: string, now: number): { expired: boolean; days: number; hours: number; minutes: number } {
  const ms = Date.parse(gateExpiresAt) - now
  if (!Number.isFinite(ms) || ms <= 0) return { expired: true, days: 0, hours: 0, minutes: 0 }
  const minutes = Math.floor(ms / 60_000)
  return { expired: false, days: Math.floor(minutes / 1440), hours: Math.floor((minutes % 1440) / 60), minutes: minutes % 60 }
}

export const canCancel = (s: RunStatus): boolean => s === 'pending' || s === 'outline_building' || s === 'awaiting_outline_approval' || s === 'generating'
/** Resume is for a pause on quota only; a suspended workspace resumes on reactivation, with no action. */
export const canResume = (r: Pick<Run, 'status' | 'failureReason'>): boolean => r.status === 'suspended' && r.failureReason === 'quota_exhausted'
export const canRegenerate = (s: RunStatus): boolean => s === 'complete'
export const canStartAgain = (s: RunStatus): boolean => s === 'failed'
/** The human gate: the outline is ready and the run waits on a person. */
export const outlineIsEditable = (r: Pick<Run, 'status' | 'outline'>): boolean =>
  r.status === 'awaiting_outline_approval' && r.outline.state === 'ready' && r.outline.version !== undefined

/** The numbers of "{complete} of {total} sections · {gap} gaps · {failed} failed". */
export const progressValues = (p: RunProgress) => ({ complete: p.complete, total: p.total, gap: p.gap, failed: p.failed })

// Outline editing (C11a): reorder, remove and add. Entries keep their ref; a new entry gets a fresh one.

export function moveEntry<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list]
  const next = [...list]
  ;[next[index], next[to]] = [next[to]!, next[index]!]
  return next
}

export const removeEntry = (list: readonly OutlineSection[], ref: string): OutlineSection[] => list.filter((e) => e.ref !== ref)

/** A ref no entry uses: the type itself, then `type-2`, `type-3`... */
export function freshRef(type: string, taken: readonly string[]): string {
  if (!taken.includes(type)) return type
  let n = 2
  while (taken.includes(`${type}-${n}`)) n += 1
  return `${type}-${n}`
}

export const addEntry = (list: readonly OutlineSection[], type: string): OutlineSection[] => [
  ...list,
  { ref: freshRef(type, list.map((e) => e.ref)), type },
]

export const sameOutline = (a: readonly OutlineSection[], b: readonly OutlineSection[]): boolean =>
  a.length === b.length && a.every((e, i) => e.ref === b[i]!.ref && e.type === b[i]!.type)

/** W-4 takes at most 200 entries. */
export const OUTLINE_MAX = 200

/** "technical_approach" read as words, for a type no Domain Profile label covers. */
export function humanizeType(type: string): string {
  const words = type.replace(/[_-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The Domain Profile label of a section type (Tender's list), or the type read as words. */
export const typeLabel = (labels: Readonly<Record<string, string>>, type: string): string => labels[type] ?? humanizeType(type)
