// Effects disconnected and reconnected (Suspense, Activity) after Tiptap has destroyed the editor.
import { act, render, screen } from '@testing-library/react'
import { Activity, type ReactNode } from 'react'
import { expect, test } from 'vitest'
import { SectionEditor } from '../../src/presentation/components/drafting/SectionEditor'

const noop = () => {}
const view = (mode: 'visible' | 'hidden', wrap: (node: ReactNode) => ReactNode) =>
  wrap(
    <Activity mode={mode}>
      <SectionEditor
        content={{ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Body' }] }] }}
        editable
        label="Body"
        marker=""
        onChange={noop}
        onPassageAction={noop}
      />
    </Activity>,
  )

test('survives its effects reconnecting after the editor was destroyed', async () => {
  const wrap = (node: ReactNode) => node
  const { rerender } = render(view('visible', wrap))
  rerender(view('hidden', wrap))
  await act(() => new Promise((resolve) => setTimeout(resolve, 20))) // past Tiptap's scheduled destroy
  rerender(view('visible', wrap))
  expect((await screen.findByRole('textbox', { name: 'Body' })).textContent).toBe('Body')
})
