import type { Editor } from '@tiptap/core'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { DocumentFiles } from '../../src/application/ports/documentFiles'
import { draftingSession } from '../../src/infrastructure/fixtures/draftingRepository'
import { docxFiles } from '../../src/infrastructure/files/docx'
import { DependenciesProvider } from '../../src/presentation/dependencies'

const ID = 'sec-methodology'
const section = () => draftingSession().currentSection(ID)!
const json = () => JSON.stringify(section().content)

async function open(overrides: Parameters<typeof createDependencies>[0] = {}) {
  render(
    <DependenciesProvider value={createDependencies(overrides)}>
      <MemoryRouter initialEntries={[`/drafting/sections/${ID}`]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  )
  const box = await screen.findByRole('textbox', { name: 'Section text' })
  return { box, editor: (box as HTMLElement & { editor: Editor }).editor }
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('editor toolbar', () => {
  it('formats from the toolbar and keeps the formatting', async () => {
    const { editor } = await open()
    act(() => void editor.commands.setTextSelection({ from: 1, to: 4 }))
    for (const name of ['Bold', 'Italic', 'Strikethrough', 'Underline', 'Highlight']) press(name)
    for (const type of ['bold', 'italic', 'strike', 'underline', 'highlight']) expect(json()).toContain(`"${type}"`)

    for (const name of ['Align centre', 'Align right', 'Justify', 'Align left', 'Align centre']) press(name)
    expect(json()).toContain('"textAlign":"center"')

    fireEvent.change(screen.getByRole('combobox', { name: 'Text style' }), { target: { value: '2' } })
    expect(section().content!.content![0]!.type).toBe('heading')
    fireEvent.change(screen.getByRole('combobox', { name: 'Text style' }), { target: { value: '0' } })
    press('Bulleted list')
    expect(json()).toContain('bulletList')
    press('Numbered list')
    expect(json()).toContain('orderedList')
    press('Insert table')
    expect(json()).toContain('tableCell')
    press('Undo')
    press('Redo')
  })

  it('zooms within its limits', async () => {
    await open()
    press('Zoom in')
    expect(screen.getByText('110%')).toBeInTheDocument()
    press('Zoom out')
    press('Zoom out')
    press('Zoom out')
    press('Zoom out')
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  })

  it('replaces a selection in a list item without breaking the list', async () => {
    const { editor } = await open()
    act(() => void editor.commands.setContent('<ul><li><p>Keep this word</p></li></ul>', { emitUpdate: true }))
    act(() => void editor.commands.setTextSelection({ from: 8, to: 12 }))
    press('Rewrite')
    press('Generate')
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }, { timeout: 5000 }))

    expect(section().content!.content![0]!.type).toBe('bulletList')
    expect(section().paragraphs[0]).toMatch(/^Keep .+ word$/)
    expect(section().paragraphs[0]).not.toBe('Keep this word')
  }, 15_000)
})

describe('Word files', () => {
  it('writes a formatted body and reads it back', async () => {
    const { editor } = await open()
    act(
      () =>
        void editor.commands.setContent(
          '<h1>Plan</h1><p style="text-align: center"><strong>Bold</strong> <em>it</em> <u>u</u> <s>s</s> <mark>m</mark></p>' +
            '<ul><li><p>Dot</p><ul><li><p>Deeper</p></li></ul></li></ul><ol><li><p>One</p></li></ol>' +
            '<table><tbody><tr><th><p>Head</p></th></tr><tr><td><p>Cell</p></td></tr></tbody></table>',
        ),
    )
    const blob = await docxFiles.writeDocx('Title', editor.getJSON() as never)
    const html = await docxFiles.readDocx(await blob.arrayBuffer())
    for (const text of ['Title', 'Plan', 'Bold', 'Deeper', 'One', 'Cell']) expect(html).toContain(text)
    expect(html).toContain('<table>')
  })

  const files = (over: Partial<DocumentFiles>): DocumentFiles => ({
    readDocx: () => Promise.resolve('<h2>From Word</h2><p>Body text</p>'),
    writeDocx: () => Promise.resolve(new Blob(['x'])),
    ...over,
  })
  const pick = () =>
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [new File(['x'], 'bid.docx')] } })

  it('opens a file into the editor', async () => {
    await open({ documents: files({}) })
    press('Open .docx')
    pick()
    expect(await screen.findByText('Opened bid.docx.')).toBeInTheDocument()
    expect(section().paragraphs).toEqual(['From Word', 'Body text'])
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [] } })
  })

  it('downloads the body, and says when a file cannot be opened or created', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const writeDocx = vi.fn(() => Promise.resolve(new Blob(['x'])))
    await open({ documents: files({ writeDocx, readDocx: () => Promise.reject(new Error('bad')) }) })
    press('Download .docx')
    await waitFor(() => expect(click).toHaveBeenCalled())

    pick()
    expect(await screen.findByText("That file couldn't be opened.")).toBeInTheDocument()

    writeDocx.mockRejectedValueOnce(new Error('bad'))
    press('Download .docx')
    expect(await screen.findByText("The file couldn't be created.")).toBeInTheDocument()
    click.mockRestore()
  })
})
