import { Extension, type Editor } from '@tiptap/core'
import Highlight from '@tiptap/extension-highlight'
import { TableKit } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import StarterKit from '@tiptap/starter-kit'
import type { PassageSelection } from '../../../domain/rules/passage'

/** AI text shown in the document before the author accepts it. Never part of the text. */
export type Preview = { text: string; replaces?: PassageSelection }

export const previewKey = new PluginKey<Preview | null>('suggestionPreview')

/** The blocks that hold text, in document order, with their positions: the paragraph numbering of a selection. */
export function textBlocks(doc: Node): { pos: number; node: Node }[] {
  const blocks: { pos: number; node: Node }[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    blocks.push({ pos, node })
    return false
  })
  return blocks
}

export const readTexts = (editor: Editor): string[] => textBlocks(editor.state.doc).map(({ node }) => node.textContent)

/** Draws the source marker after the first paragraph. It is a decoration, so it is never part of the text. */
const SourceMarker = Extension.create<{ label: string }>({
  name: 'sourceMarker',
  addOptions: () => ({ label: '' }),
  addProseMirrorPlugins() {
    const { label } = this.options
    return [
      new Plugin({
        props: {
          decorations(state) {
            const first = textBlocks(state.doc)[0]
            if (!label || !first) return null
            const marker = document.createElement('span')
            marker.className =
              'ms-1 rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-800 dark:bg-aura-primary-soft dark:text-aura-primary'
            marker.textContent = label
            const end = first.pos + first.node.nodeSize - 1
            return DecorationSet.create(state.doc, [Decoration.widget(end, marker, { side: 1 })])
          },
        },
      }),
    ]
  },
})

/** Draws the suggestion: the text it would replace is struck through, the new text sits highlighted below. */
const SuggestionPreview = Extension.create({
  name: 'suggestionPreview',
  addProseMirrorPlugins() {
    return [
      new Plugin<Preview | null>({
        key: previewKey,
        state: {
          init: () => null,
          apply: (tr, value) => {
            const next = tr.getMeta(previewKey) as { preview: Preview | null } | undefined
            return next ? next.preview : value
          },
        },
        props: {
          decorations(state) {
            const preview = previewKey.getState(state)
            if (!preview) return null
            const block = document.createElement('div')
            block.setAttribute('data-suggestion', '')
            block.className =
              'my-2 whitespace-pre-wrap rounded-md border-b-2 border-violet-400 bg-gradient-to-r from-orange-50 to-fuchsia-100 px-2 py-1 text-gray-900'
            block.textContent = preview.text
            const found: Decoration[] = []
            let after = state.doc.content.size
            const range = preview.replaces
            const blocks = textBlocks(state.doc)
            const start = range && blocks[range.start.paragraph]
            const end = range && blocks[range.end.paragraph]
            if (range && start && end) {
              const from = start.pos + 1 + range.start.offset
              const to = end.pos + 1 + range.end.offset
              if (to <= state.doc.content.size) {
                found.push(Decoration.inline(from, to, { class: 'text-red-700 line-through' }))
                after = state.doc.resolve(to).after(1)
              }
            }
            found.push(Decoration.widget(after, block, { side: 1 }))
            return DecorationSet.create(state.doc, found)
          },
        },
      }),
    ]
  },
})

export function editorExtensions(marker: string) {
  return [
    // A hard break would shift text offsets against the block's text; links are not part of a proposal section yet.
    StarterKit.configure({ hardBreak: false, link: false, heading: { levels: [1, 2, 3] } }),
    Highlight,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TableKit,
    SourceMarker.configure({ label: marker }),
    SuggestionPreview,
  ]
}
