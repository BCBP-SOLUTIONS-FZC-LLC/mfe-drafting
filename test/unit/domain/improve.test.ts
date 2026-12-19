import { describe, expect, it } from 'vitest'
import { claimChunks } from '../../../src/domain/rules/citations'
import { buildImprovePrompt, buildReviewContext, hasNul } from '../../../src/domain/rules/improve'

describe('buildImprovePrompt', () => {
  it('quotes the current text under the instruction', () => {
    expect(buildImprovePrompt('Shorten it', ' Some text. ')).toEqual({
      prompt: 'Shorten it\n\nCurrent text:\n"""\nSome text.\n"""',
      quoted: true,
    })
  })

  it('sends only the instruction when there is no text to quote', () => {
    expect(buildImprovePrompt('Write it', '  ')).toEqual({ prompt: 'Write it', quoted: false })
  })

  it('stays within the limit: when quoting would exceed it, only the instruction is sent', () => {
    const full = buildImprovePrompt('I', 'x'.repeat(20)).prompt
    const fits = buildImprovePrompt('I', 'x'.repeat(20), full.length)
    expect(fits.quoted).toBe(true)
    expect(fits.prompt).toHaveLength(full.length)
    expect(buildImprovePrompt('I', 'x'.repeat(20), full.length - 1)).toEqual({ prompt: 'I', quoted: false })
    expect(buildImprovePrompt('I', 'x'.repeat(8000)).quoted).toBe(false)
  })
})

describe('buildReviewContext', () => {
  it('keeps the open comments only', () => {
    const c = (id: string, status: 'open' | 'resolved') => ({ id, author: `a-${id}`, body: `b-${id}`, status, at: '2026-01-01T00:00:00Z' })
    expect(buildReviewContext([c('1', 'open'), c('2', 'resolved')])).toEqual({
      comments: [{ author: 'a-1', body: 'b-1', at: '2026-01-01T00:00:00Z' }],
    })
  })
})

describe('hasNul', () => {
  it('finds a NUL character', () => {
    expect(hasNul('a\u0000b')).toBe(true)
    expect(hasNul('ab')).toBe(false)
  })
})

describe('claimChunks', () => {
  it('has no chunks for an unsupported or gap claim, the corrected ones for a miscited claim, and the cited ones otherwise', () => {
    expect(claimChunks({ claimOrdinal: 1, outcome: 'unsupported', citedChunkIds: ['a'] })).toEqual({ ids: [], corrected: false })
    expect(claimChunks({ claimOrdinal: 1, outcome: 'gap', citedChunkIds: [] })).toEqual({ ids: [], corrected: false })
    expect(claimChunks({ claimOrdinal: 1, outcome: 'miscited', citedChunkIds: ['a'], correctedChunkIds: ['b'] })).toEqual({ ids: ['b'], corrected: true })
    expect(claimChunks({ claimOrdinal: 1, outcome: 'miscited', citedChunkIds: ['a'] })).toEqual({ ids: ['a'], corrected: false })
    expect(claimChunks({ claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['a'] })).toEqual({ ids: ['a'], corrected: false })
  })
})
