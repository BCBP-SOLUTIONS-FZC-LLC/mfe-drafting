import type { Editor } from '@tiptap/core'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../src/app/App'
import { draftingSession } from '../../src/infrastructure/fixtures/draftingRepository'
import { startPlatform } from '../fixtures/platform'

const ID = 'sec-methodology'
const paragraphs = () => draftingSession().currentSection(ID)!.paragraphs

async function open(query = '') {
  render(
    <MemoryRouter initialEntries={[`/drafting/sections/${ID}${query}`]}>
      <Routes>
        <Route path="/drafting/*" element={<App />} />
      </Routes>
    </MemoryRouter>,
  )
  const box = await screen.findByRole('textbox', { name: 'Section text' })
  return { box, editor: (box as HTMLElement & { editor: Editor }).editor }
}

/** happy-dom cannot type into contenteditable, so the edit goes through the editor's own commands. */
const type = (editor: Editor, text: string) => act(() => void editor.commands.insertContentAt(1, text))

describe('section editor', () => {
  it('writes typed text and new paragraphs to the Section', async () => {
    const { box, editor } = await open()
    const before = paragraphs()
    expect(box).toHaveAttribute('contenteditable', 'true')

    type(editor, 'Edited. ')
    expect(paragraphs()[0]).toBe(`Edited. ${before[0]}`)

    act(() => void editor.chain().focus('end').splitBlock().run())
    expect(paragraphs()).toHaveLength(before.length + 1)
    expect(paragraphs().at(-1)).toBe('')
  })

  it('keeps the source marker out of the text', async () => {
    const { box } = await open()
    expect(box).toHaveTextContent('[1]')
    expect(paragraphs().join('')).not.toContain('[1]')
  })

  it('keeps pasted formatting and drops unsafe markup', async () => {
    const { box, editor } = await open()
    act(() => {
      editor.commands.focus('start')
      editor.view.pasteHTML('<b>Bold</b><img src=x onerror=alert(1)> ')
    })
    expect(box.querySelector('strong')).toHaveTextContent('Bold')
    expect(box.querySelector('img, [onerror]')).toBeNull()
    expect(paragraphs()[0]).toMatch(/^Bold/)
  })

  it('restores the saved text on Discard Mine', async () => {
    const { box, editor } = await open()
    const before = paragraphs()
    type(editor, 'Unsaved. ')

    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard Mine' }))

    expect(paragraphs()).toEqual(before)
    expect(box).not.toHaveTextContent('Unsaved.')
  })

  it('keeps the edits on Merge Changes', async () => {
    const { editor } = await open()
    type(editor, 'Kept. ')

    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Merge Changes' }))

    expect(paragraphs()[0]).toMatch(/^Kept\. /)
  })

  it('shows text added from outside the editor', async () => {
    const { box } = await open()
    act(() => draftingSession().insertParagraph(ID, 'From AI one.\n\nFrom AI two.'))
    expect(box).toHaveTextContent('From AI two.')
    expect(paragraphs().slice(-2)).toEqual(['From AI one.', 'From AI two.'])
  })

  it('cannot be edited in review mode', async () => {
    const { box } = await open('?mode=review')
    expect(box).toHaveAttribute('contenteditable', 'false')
  })

  it('cannot be edited without the write permission', async () => {
    startPlatform({ permissions: ['read:tender'] })
    const { box } = await open()
    expect(box).toHaveAttribute('contenteditable', 'false')
  })
})
