import { describe, expect, it } from 'vitest'
import { diffWords, hasChanges, splitMarkers } from '../../../src/domain/rules/textDiff'

const text = (segs: { text: string }[]) => segs.map((s) => s.text).join('')
const changed = (segs: { text: string; changed: boolean }[]) => segs.filter((s) => s.changed).map((s) => s.text)

describe('diffWords', () => {
  it('marks nothing for identical text', () => {
    const d = diffWords('a b c', 'a b c')
    expect(hasChanges(d)).toBe(false)
    expect(d.before).toEqual([{ text: 'a b c', changed: false }])
    expect(d.after).toEqual(d.before)
  })

  it('marks added words on the after side only', () => {
    const d = diffWords('phased delivery model', 'phased delivery model covering build')
    expect(text(d.after)).toBe('phased delivery model covering build')
    expect(changed(d.after).join('').trim()).toBe('covering build')
    expect(changed(d.before)).toEqual([])
    expect(hasChanges(d)).toBe(true)
  })

  it('marks removed words on the before side only', () => {
    const d = diffWords('one two three', 'one three')
    expect(changed(d.before).join('').trim()).toBe('two')
    expect(changed(d.after)).toEqual([])
  })

  it('marks both sides for a replaced word and keeps both texts whole', () => {
    const d = diffWords('monthly reporting [c-02]', 'weekly reporting [c-02]')
    expect(text(d.before)).toBe('monthly reporting [c-02]')
    expect(text(d.after)).toBe('weekly reporting [c-02]')
    expect(changed(d.before)).toEqual(['monthly'])
    expect(changed(d.after)).toEqual(['weekly'])
  })

  it('handles an empty side', () => {
    expect(diffWords('', 'new text').before).toEqual([])
    expect(changed(diffWords('', 'new text').after)).toEqual(['new text'])
    expect(changed(diffWords('old', '').before)).toEqual(['old'])
    expect(diffWords('', '').after).toEqual([])
  })

  it('falls back to wholly changed text when the texts are too large to compare', () => {
    const big = Array.from({ length: 2100 }, (_, i) => `w${i}`).join(' ')
    const other = Array.from({ length: 2100 }, (_, i) => `x${i}`).join(' ')
    const d = diffWords(big, other)
    expect(d.before).toEqual([{ text: big, changed: true }])
    expect(d.after).toEqual([{ text: other, changed: true }])
    expect(diffWords(big, '').after).toEqual([])
    expect(diffWords('', big).before).toEqual([])
  })
})

describe('splitMarkers', () => {
  it('splits at [c-NN] markers and tags them', () => {
    expect(splitMarkers('A [c-01] b [c-12].')).toEqual([
      { text: 'A ' },
      { text: '[c-01]', marker: 'c-01' },
      { text: ' b ' },
      { text: '[c-12]', marker: 'c-12' },
      { text: '.' },
    ])
    expect(splitMarkers('plain')).toEqual([{ text: 'plain' }])
    expect(splitMarkers('[x-1]')).toEqual([{ text: '[x-1]' }])
  })
})
