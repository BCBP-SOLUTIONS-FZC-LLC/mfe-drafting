import type { Editor } from '@tiptap/core'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { docFromParagraphs } from '../../src/domain/entities/richText'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { GenerationStream } from '../../src/application/ports/generationStream'
import { draftingSession } from '../../src/infrastructure/fixtures/draftingRepository'
import { fixtureGenerationStream } from '../../src/infrastructure/fixtures/generationStream'
import { DependenciesProvider } from '../../src/presentation/dependencies'

const ID = 'sec-methodology'
const section = () => draftingSession().currentSection(ID)!

async function open(stream?: GenerationStream) {
  const app = (
    <MemoryRouter initialEntries={[`/drafting/sections/${ID}`]}>
      <Routes>
        <Route path="/drafting/*" element={<App />} />
      </Routes>
    </MemoryRouter>
  )
  render(stream ? <DependenciesProvider value={createDependencies({ generation: stream })}>{app}</DependenciesProvider> : app)
  const box = await screen.findByRole('textbox', { name: 'Section text' })
  return (box as HTMLElement & { editor: Editor }).editor
}

/** Selects the first three characters of the first paragraph, "The". */
const select = (editor: Editor) => act(() => void editor.commands.setTextSelection({ from: 1, to: 4 }))

describe('ask AI about selected text', () => {
  it('shows the menu only while text is selected', async () => {
    const editor = await open()
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    select(editor)
    expect(screen.getByRole('toolbar', { name: 'Ask AI about the selected text' })).toBeInTheDocument()
    act(() => void editor.commands.setTextSelection(1))
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
  })

  it('handles Select All', async () => {
    const editor = await open()
    act(() => void editor.commands.selectAll())
    fireEvent.click(screen.getByRole('button', { name: 'Rewrite' }))
    expect(screen.getByRole('complementary', { name: 'AI Assistant' }).querySelector('blockquote')!.textContent).toBe(section().paragraphs.join('\n\n'))
  })

  it('sends the passage with a rewrite, then replaces only the selection', async () => {
    const stream = fixtureGenerationStream()
    const draft = vi.spyOn(stream, 'draft')
    const editor = await open(stream)
    const before = section().paragraphs[0]!
    select(editor)
    fireEvent.click(screen.getByRole('button', { name: 'Shorten' }))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Replace selection' }, { timeout: 5000 }))

    expect(draft.mock.calls[0]![0].userPrompt).toContain('Make this shorter')
    expect(draft.mock.calls[0]![0].userPrompt).toContain('"""\nThe\n"""')
    expect(section().paragraphs[0]!.endsWith(before.slice(3))).toBe(true)
    expect(section().paragraphs[0]).not.toBe(before)
    expect(section().aiProvenance?.passage).toBe(true)
    expect(screen.getByText('Edited, not re-checked')).toBeInTheDocument()
  }, 15_000)

  it('asks a question about the passage and inserts the answer below', async () => {
    const stream = fixtureGenerationStream()
    const answer = vi.spyOn(stream, 'answer')
    const editor = await open(stream)
    const before = section().paragraphs
    select(editor)
    fireEvent.click(screen.getByRole('button', { name: 'Ask about this' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Insert below' }, { timeout: 5000 }))

    expect(answer.mock.calls[0]![0].question).toContain('"""\nThe\n"""')
    expect(section().paragraphs[0]).toBe(before[0])
    expect(section().paragraphs.length).toBeGreaterThan(before.length)
  }, 15_000)

  it('writes nothing if the selected text changed in the meantime', async () => {
    const editor = await open()
    select(editor)
    fireEvent.click(screen.getByRole('button', { name: 'Rewrite' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    const replace = await screen.findByRole('button', { name: 'Replace selection' }, { timeout: 5000 })
    act(() => draftingSession().editBody(ID, docFromParagraphs(['Changed elsewhere.'])))
    fireEvent.click(replace)

    expect(section().paragraphs).toEqual(['Changed elsewhere.'])
    expect(screen.getByText('The selected text changed, so nothing was written.')).toBeInTheDocument()
  }, 15_000)

  it('refuses a passage too long for the request', async () => {
    const editor = await open()
    act(() => draftingSession().editBody(ID, docFromParagraphs(['x'.repeat(8000)])))
    act(() => void editor.commands.selectAll())
    fireEvent.click(screen.getByRole('button', { name: 'Custom instruction' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instruction' }), { target: { value: 'Go' } })
    expect(screen.getByText('The selected text is too long. Select less.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate' })).toBeDisabled()
  })

  it('shows the suggestion in the document, and Accept applies it', async () => {
    const editor = await open()
    const before = section().paragraphs[0]!
    select(editor)
    fireEvent.click(screen.getByRole('button', { name: 'Rewrite' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    const accept = await screen.findByRole('button', { name: 'Accept' }, { timeout: 5000 })

    const box = screen.getByRole('textbox', { name: 'Section text' })
    expect(box.querySelector('[data-suggestion]')).not.toBeNull()
    expect(box.querySelector('.line-through')).toHaveTextContent('The')
    expect(section().paragraphs[0]).toBe(before)

    fireEvent.click(accept)
    expect(section().paragraphs[0]).not.toBe(before)
    expect(box.querySelector('[data-suggestion]')).toBeNull()
  }, 15_000)

  it('leaves the text alone on Reject', async () => {
    const editor = await open()
    const before = section().paragraphs
    select(editor)
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }, { timeout: 5000 }))

    expect(section().paragraphs).toEqual(before)
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
  }, 15_000)

  it('undoes and redoes from the buttons', async () => {
    const editor = await open()
    const before = section().paragraphs[0]!
    act(() => void editor.commands.insertContentAt(1, 'X '))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(section().paragraphs[0]).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(section().paragraphs[0]).toBe(`X ${before}`)
  })
})
