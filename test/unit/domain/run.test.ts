import { describe, expect, it } from 'vitest'
import { RUN_FAILURE_REASONS, RUN_STATUSES } from '../../../src/domain/entities/drafting'
import {
  addEntry,
  canCancel,
  canRegenerate,
  canResume,
  canStartAgain,
  freshRef,
  gateCountdown,
  gateWindowDays,
  humanizeType,
  isTerminalStatus,
  knownFailureReason,
  moveEntry,
  outlineIsEditable,
  pollIntervalMs,
  progressValues,
  removeEntry,
  sameOutline,
  statusKey,
  typeLabel,
} from '../../../src/domain/rules/run'

describe('polling interval (prompt: Live progress and caching)', () => {
  const visible = { visible: true, backedOff: false }
  it('is 5 s while pending, building the outline or generating, and the page is visible', () => {
    for (const s of ['pending', 'outline_building', 'generating'] as const) expect(pollIntervalMs(s, visible)).toBe(5_000)
  })
  it('waits while the page is hidden for those three', () => {
    for (const s of ['pending', 'outline_building', 'generating'] as const) expect(pollIntervalMs(s, { visible: false, backedOff: false })).toBeNull()
  })
  it('is 30 s while waiting on a person or on quota, visible or not', () => {
    for (const s of ['awaiting_outline_approval', 'suspended'] as const) {
      expect(pollIntervalMs(s, visible)).toBe(30_000)
      expect(pollIntervalMs(s, { visible: false, backedOff: false })).toBe(30_000)
    }
  })
  it('stops at complete, failed and cancelled', () => {
    for (const s of ['complete', 'failed', 'cancelled'] as const) {
      expect(isTerminalStatus(s)).toBe(true)
      expect(pollIntervalMs(s, visible)).toBeNull()
    }
    expect(isTerminalStatus('generating')).toBe(false)
  })
  it('backs off to 30 s after a failed read', () => {
    expect(pollIntervalMs('generating', { visible: true, backedOff: true })).toBe(30_000)
  })
})

describe('status and failure vocabulary', () => {
  it('has a key for every status, and reads a suspended run by its reason', () => {
    for (const s of RUN_STATUSES) expect(statusKey(s)).toMatch(/^run\.status\./)
    expect(statusKey('suspended', 'quota_exhausted')).toBe('run.status.suspended.quota_exhausted')
    expect(statusKey('suspended', 'tenant_suspended')).toBe('run.status.suspended.tenant_suspended')
    expect(statusKey('suspended')).toBe('run.status.suspended')
    expect(statusKey('suspended', 'internal')).toBe('run.status.suspended')
    expect(statusKey('failed', 'internal')).toBe('run.status.failed')
  })
  it('reads an unknown reason as internal', () => {
    for (const r of RUN_FAILURE_REASONS) expect(knownFailureReason(r)).toBe(r)
    expect(knownFailureReason('cosmic_rays')).toBe('internal')
    expect(knownFailureReason(undefined)).toBe('internal')
  })
  it('names the approval window in days', () => {
    expect(gateWindowDays('2026-12-01T00:00:00Z', '2026-12-08T00:00:00Z')).toBe(7)
    expect(gateWindowDays('2026-12-01T00:00:00Z', '2026-12-01T06:00:00Z')).toBe(1)
    expect(gateWindowDays(undefined, '2026-12-08T00:00:00Z')).toBeUndefined()
    expect(gateWindowDays('2026-12-08T00:00:00Z', '2026-12-01T00:00:00Z')).toBeUndefined()
    expect(gateWindowDays('x', 'y')).toBeUndefined()
  })
  it('counts down to the gate', () => {
    const now = Date.parse('2026-12-01T00:00:00Z')
    expect(gateCountdown('2026-12-02T03:04:00Z', now)).toEqual({ expired: false, days: 1, hours: 3, minutes: 4 })
    expect(gateCountdown('2026-12-01T00:00:00Z', now).expired).toBe(true)
    expect(gateCountdown('nonsense', now).expired).toBe(true)
  })
  it('puts the counts in the progress line', () => {
    expect(progressValues({ total: 5, complete: 2, gap: 1, failed: 1 })).toEqual({ total: 5, complete: 2, gap: 1, failed: 1 })
  })
})

describe('which actions a status allows (spec §2.5)', () => {
  it('cancels only while the run is live and not paused', () => {
    const can = RUN_STATUSES.filter(canCancel)
    expect(can).toEqual(['pending', 'outline_building', 'awaiting_outline_approval', 'generating'])
  })
  it('resumes only a pause on quota', () => {
    expect(canResume({ status: 'suspended', failureReason: 'quota_exhausted' })).toBe(true)
    expect(canResume({ status: 'suspended', failureReason: 'tenant_suspended' })).toBe(false)
    expect(canResume({ status: 'suspended' })).toBe(false)
    expect(canResume({ status: 'generating', failureReason: 'quota_exhausted' })).toBe(false)
  })
  it('regenerates after complete, and starts again after failed', () => {
    expect(RUN_STATUSES.filter(canRegenerate)).toEqual(['complete'])
    expect(RUN_STATUSES.filter(canStartAgain)).toEqual(['failed'])
  })
  it('edits the outline only at the gate with a version', () => {
    const base = { status: 'awaiting_outline_approval', outline: { state: 'ready', version: 1, sections: [] } } as const
    expect(outlineIsEditable(base)).toBe(true)
    expect(outlineIsEditable({ ...base, status: 'generating' })).toBe(false)
    expect(outlineIsEditable({ ...base, outline: { ...base.outline, state: 'revising' } })).toBe(false)
    expect(outlineIsEditable({ ...base, outline: { state: 'ready', sections: [] } })).toBe(false)
  })
})

describe('outline editing', () => {
  const list = [
    { ref: 'a', type: 'alpha' },
    { ref: 'b', type: 'beta' },
    { ref: 'c', type: 'gamma' },
  ]
  it('moves an entry and ignores a move off either end', () => {
    expect(moveEntry(list, 0, 1).map((e) => e.ref)).toEqual(['b', 'a', 'c'])
    expect(moveEntry(list, 2, -1).map((e) => e.ref)).toEqual(['a', 'c', 'b'])
    expect(moveEntry(list, 0, -1)).toEqual(list)
    expect(moveEntry(list, 2, 1)).toEqual(list)
    expect(moveEntry(list, 9, 1)).toEqual(list)
  })
  it('removes by ref, keeping the others as they were', () => {
    expect(removeEntry(list, 'b')).toEqual([list[0], list[2]])
  })
  it('gives a new entry a ref no entry has', () => {
    expect(freshRef('delta', ['a'])).toBe('delta')
    expect(freshRef('alpha', ['alpha'])).toBe('alpha-2')
    expect(freshRef('alpha', ['alpha', 'alpha-2'])).toBe('alpha-3')
    expect(addEntry(list, 'alpha')).toEqual([...list, { ref: 'alpha', type: 'alpha' }])
    expect(addEntry(list, 'zeta').at(-1)).toEqual({ ref: 'zeta', type: 'zeta' })
  })
  it('compares outlines by ref and type in order', () => {
    expect(sameOutline(list, [...list])).toBe(true)
    expect(sameOutline(list, list.slice(0, 2))).toBe(false)
    expect(sameOutline(list, [list[1]!, list[0]!, list[2]!])).toBe(false)
    expect(sameOutline(list, [list[0]!, list[1]!, { ref: 'c', type: 'other' }])).toBe(false)
  })
  it('labels a type from the Domain Profile, or reads it as words', () => {
    expect(typeLabel({ risk_matrix: 'Risk matrix (profile)' }, 'risk_matrix')).toBe('Risk matrix (profile)')
    expect(typeLabel({}, 'delivery_plan')).toBe('Delivery plan')
    expect(humanizeType('a-b_c')).toBe('A b c')
    expect(humanizeType('')).toBe('')
  })
})
