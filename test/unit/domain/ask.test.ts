import { describe, expect, it } from 'vitest'
import { citedChunkIds, numberCitations, priorRefinementFor, validatePrompt } from '../../../src/domain/rules/ask'

describe('validatePrompt', () => {
  it.each([
    ['', 'empty'],
    ['   \n\t', 'empty'],
    ['a\u0000b', 'nul'],
    ['x'.repeat(4001), 'tooLong'],
    ['x'.repeat(4000), null],
    ['What is the notice period?', null],
  ])('%j -> %s', (text, expected) => {
    expect(validatePrompt(text)).toBe(expected)
  })
})

describe('priorRefinementFor', () => {
  const refinement = { refinementId: 'r1', outcome: 'success', originalQuery: ' notice period ', refinedQuery: 'termination notice' }
  it('is nothing without a refinement', () => expect(priorRefinementFor(undefined, 'q')).toBeUndefined())
  it('is discarded when the user chose their own words', () =>
    expect(priorRefinementFor({ refinement, discarded: true }, 'notice period')).toEqual({ refinementId: 'r1', action: 'discarded' }))
  it('is accepted for the same query again, ignoring surrounding spaces', () =>
    expect(priorRefinementFor({ refinement, discarded: false }, 'notice period')).toEqual({ refinementId: 'r1', action: 'accepted' }))
  it('is edited for a different query', () =>
    expect(priorRefinementFor({ refinement, discarded: false }, 'other')).toEqual({ refinementId: 'r1', action: 'edited' }))
})

describe('citations', () => {
  it('lists the map in marker order, then cited chunks no marker names, skipping unsupported and gap claims', () => {
    const ids = citedChunkIds({
      citationMap: { 'c-10': 'z', 'c-02': 'a' },
      citations: [
        { claimOrdinal: 1, outcome: 'supported', citedChunkIds: ['a', 'b'] },
        { claimOrdinal: 2, outcome: 'miscited', citedChunkIds: ['x'], correctedChunkIds: ['c'] },
        { claimOrdinal: 3, outcome: 'miscited', citedChunkIds: ['d'] },
        { claimOrdinal: 4, outcome: 'unsupported', citedChunkIds: ['u'] },
        { claimOrdinal: 5, outcome: 'gap', citedChunkIds: ['g'] },
      ],
    })
    expect(ids).toEqual(['a', 'z', 'b', 'c', 'd'])
  })

  it('works without a map', () => expect(citedChunkIds({ citations: [] })).toEqual([]))

  it('renumbers markers by first use, drops unknown ones and appends unmarked sources', () => {
    const r = numberCitations('One [c-07] two [c-03] again [c-07] gone [c-99].', { 'c-07': 'x', 'c-03': 'y' }, ['y', 'w'])
    expect(r.text).toBe('One [1] two [2] again [1] gone.')
    expect(r.order).toEqual(['x', 'y', 'w'])
  })

  it('drops every marker when there is no map', () => {
    expect(numberCitations('A [c-01].', undefined)).toEqual({ text: 'A.', order: [] })
  })
})
