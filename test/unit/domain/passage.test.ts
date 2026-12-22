import { describe, expect, it } from 'vitest'
import { blockTexts, docFromParagraphs, paragraphNode } from '../../../src/domain/entities/richText'
import { passagePrompt, passageText } from '../../../src/domain/rules/passage'

const body = ['Alpha beta gamma.', 'Delta epsilon.', 'Zeta.']
const within = { start: { paragraph: 0, offset: 6 }, end: { paragraph: 0, offset: 10 }, text: 'beta' }
const across = { start: { paragraph: 0, offset: 11 }, end: { paragraph: 1, offset: 5 }, text: 'gamma.\n\nDelta' }

describe('passage rules', () => {
  it('reads a selection within and across paragraphs', () => {
    expect(passageText(body, within.start, within.end)).toBe('beta')
    expect(passageText(body, across.start, across.end)).toBe(across.text)
  })

  it('numbers the text blocks of a formatted body in order', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', content: [{ type: 'text', text: 'Title' }] },
        { type: 'bulletList', content: [{ type: 'listItem', content: [paragraphNode('One'), paragraphNode('')] }] },
      ],
    }
    expect(blockTexts(doc)).toEqual(['Title', 'One', ''])
    expect(blockTexts(docFromParagraphs([]))).toEqual([''])
  })

  it('puts the passage in the request', () => {
    expect(passagePrompt('ask', 'Why?', 'beta')).toContain('The question is about this passage:\n"""\nbeta')
    expect(passagePrompt('shorten', 'Shorter', 'beta')).toContain('Return only the new passage:\n"""\nbeta')
  })
})
