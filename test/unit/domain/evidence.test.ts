import { describe, expect, it } from 'vitest'
import { claimsFraction, fallbackKey, normaliseTier, rollupTier } from '../../../src/domain/rules/evidence'
import type { EvidenceTier } from '../../../src/domain/entities/generation'

const sec = (ref: string, tier?: EvidenceTier | string) => ({ ref, tier: tier as EvidenceTier | undefined })

describe('evidence rules', () => {
  it('rolls up to the lowest tier and names the section that produced it', () => {
    const r = rollupTier([sec('a', 'SUPPORTED'), sec('3.2', 'INSUFFICIENT'), sec('c', 'PARTIAL')], (s) => s.tier)
    expect(r).toMatchObject({ tier: 'INSUFFICIENT', lowest: { ref: '3.2' } })
  })

  it('makes any NOT_COMPUTED section the whole roll-up, and never promotes an unknown value', () => {
    expect(rollupTier([sec('a', 'SUPPORTED'), sec('b', 'NOT_COMPUTED')], (s) => s.tier).tier).toBe('NOT_COMPUTED')
    expect(rollupTier([sec('a', 'SUPPORTED'), sec('b', 'A+')], (s) => s.tier).tier).toBe('NOT_COMPUTED')
    expect(rollupTier([sec('a', 'SUPPORTED'), sec('b', undefined)], (s) => s.tier).tier).toBe('NOT_COMPUTED')
    expect(rollupTier([], (s: { tier: EvidenceTier }) => s.tier)).toEqual({ tier: 'NOT_COMPUTED' })
  })

  it('keeps an all-supported roll-up supported', () => {
    expect(rollupTier([sec('a', 'SUPPORTED'), sec('b', 'SUPPORTED')], (s) => s.tier).tier).toBe('SUPPORTED')
    expect(normaliseTier('PARTIAL')).toBe('PARTIAL')
    expect(normaliseTier(3)).toBe('NOT_COMPUTED')
  })

  it('counts claims as a fraction of all claims', () => {
    expect(claimsFraction({ supported: 11, unsupported: 1, miscited: 0, gaps: 0 })).toEqual({ supported: 11, total: 12 })
  })

  it('maps each applied fallback to its text and branches on reason only for truncation', () => {
    const k = (stage: string, appliedFallback: string, reason = 'x') => fallbackKey({ stage, appliedFallback, reason })
    expect(k('embed', 'lexical_only')).toBe('quality.lexicalOnly')
    expect(k('dense_search', 'lexical_only')).toBe('quality.lexicalOnly')
    expect(k('lexical_search', 'dense_only')).toBe('quality.denseOnly')
    expect(k('rerank', 'fused_order')).toBe('quality.fusedOrder')
    expect(k('refine', 'raw_query')).toBe('quality.rawQuery')
    expect(k('refine_instruction', 'raw_instruction')).toBe('quality.rawInstruction')
    expect(k('pack', 'platform_default')).toBe('quality.platformDefault')
    expect(k('draft', 'text_as_received', 'truncated')).toBe('quality.truncated')
    expect(k('draft', 'text_as_received', 'other')).toBe('quality.other')
    expect(k('new_stage', 'new_fallback')).toBe('quality.other')
  })
})
