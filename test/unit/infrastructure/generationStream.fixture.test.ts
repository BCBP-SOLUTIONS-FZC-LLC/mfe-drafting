import { describe, expect, it } from 'vitest'
import type { StreamEvent } from '../../../src/application/ports/generationStream'
import {
  defaultScenario,
  enableQueryScenarios,
  fixtureGenerationStream,
  fixtureArtefactContent,
  scenarioFromQuery,
  switchedArtefactContent,
  switchedGenerationStream,
} from '../../../src/infrastructure/fixtures/generationStream'

describe('fixture scenarios', () => {
  it('reads ?aiCase= only for a known case', () => {
    expect(scenarioFromQuery('?aiCase=drop')).toBe('drop')
    expect(scenarioFromQuery('?aiCase=nope')).toBe('normal')
    expect(scenarioFromQuery('')).toBe('normal')
  })

  it('ignores the query until the standalone entry enables it', () => {
    window.history.replaceState({}, '', '/?aiCase=refusal')
    expect(defaultScenario()).toBe('normal')
    enableQueryScenarios()
    expect(defaultScenario()).toBe('refusal')
    window.history.replaceState({}, '', '/')
  })
})

describe('switched adapters', () => {
  const marker = (name: string) => ({
    answer: async () => name, draft: async () => name, regenerateSection: async () => name, resolveFactConflict: async () => name,
  }) as never

  it('picks the live stream per call from the flag, and the fixture otherwise', async () => {
    let on = false
    const s = switchedGenerationStream(() => marker('live'), marker('fixture'), () => on)
    const o = { idempotencyKey: 'k', signal: new AbortController().signal }
    const body = {} as never
    expect(await s.answer(body, o)).toBe('fixture')
    on = true
    expect(await s.answer(body, o)).toBe('live')
    expect(await s.draft(body, o)).toBe('live')
    expect(await s.regenerateSection('a', 'r', body, o)).toBe('live')
    expect(await s.resolveFactConflict('a', 'r', body, o)).toBe('live')
    on = false
    expect(await s.draft(body, o)).toBe('fixture')
  })

  it('does the same for stored text', async () => {
    let on = false
    const live = { read: async () => 'live' }
    const a = switchedArtefactContent(() => live, fixtureArtefactContent(), () => on)
    const o = { signal: new AbortController().signal }
    expect(await a.read('a', 'r', 1, o)).toContain('delivery model')
    on = true
    expect(await a.read('a', 'r', 1, o)).toBe('live')
  })
})

describe('fixture streams', () => {
  const o = () => ({ idempotencyKey: 'k', signal: new AbortController().signal })
  const body = {} as never
  const collect = async (it: AsyncIterable<StreamEvent>) => {
    const out: string[] = []
    try { for await (const e of it) out.push(e.kind) } catch { out.push('throw') }
    return out
  }

  it('defaults to the normal scenario with no scenario given', async () => {
    expect(await collect(await fixtureGenerationStream({ delayMs: 0 }).answer(body, o()))).toEqual(['draft', 'draft', 'draft', 'draft', 'verdict'])
  })

  it('scripts a regenerate as the normal case, except for a fact conflict', async () => {
    const o2 = { signal: new AbortController().signal }
    const drop = fixtureGenerationStream({ scenario: () => 'drop', delayMs: 0 })
    expect(await collect(await drop.regenerateSection('a', 'r', body, o2))).toEqual(['draft', 'draft', 'draft', 'draft', 'verdict'])
  })

  it('stops yielding once the caller aborts', async () => {
    const c = new AbortController()
    const s = fixtureGenerationStream({ scenario: () => 'normal', delayMs: 5 })
    const it = await s.draft(body, { idempotencyKey: 'k', signal: c.signal })
    const out: string[] = []
    for await (const e of it) {
      out.push(e.kind)
      c.abort()
    }
    expect(out).toEqual(['draft'])
    const c2 = new AbortController()
    c2.abort()
    expect(await collect(await s.draft(body, { idempotencyKey: 'k2', signal: c2.signal }))).toEqual([])
  })
})
