import type { Editor } from '@tiptap/core'
import { Fragment, Slice } from '@tiptap/pm/model'
import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useImperativeHandle, useState, type Ref } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { RichNode } from '../../../domain/entities/richText'
import { PASSAGE_ACTIONS, passageText, type PassageAction, type PassageSelection } from '../../../domain/rules/passage'
import { splitParagraphs } from '../../../domain/rules/section'
import { APP_ID } from '../../../shared/constants/app'
import { editorExtensions, previewKey, readTexts, textBlocks, type Preview } from './editorExtensions'
import { EditorToolbar } from './EditorToolbar'

type Menu = { selection: PassageSelection | null; top: number }

export type SectionEditorHandle = {
  /** Writes AI text over the selection, or below it. False when the selected text has changed: nothing is written. */
  applyPassage(mode: 'insert' | 'replace', selection: PassageSelection, text: string): boolean
  /** Loads HTML from an opened file in place of the body. The schema drops what it does not know. */
  load(html: string): void
  content(): RichNode
}

function selectedPassage(editor: Editor): PassageSelection | null {
  const { selection } = editor.state
  if (selection.empty) return null
  const blocks = textBlocks(editor.state.doc)
  // Select All starts and ends outside the text blocks, so each end is pulled into the nearest one.
  const point = (pos: number) => {
    let index = 0
    blocks.forEach((block, i) => {
      if (block.pos < pos) index = i
    })
    const block = blocks[index]!
    return { paragraph: index, offset: Math.min(Math.max(pos - block.pos - 1, 0), block.node.content.size) }
  }
  const start = point(selection.from)
  const end = point(selection.to)
  const text = passageText(readTexts(editor), start, end)
  return text.trim() ? { start, end, text } : null
}

/** How far below the editor's top the caret or selection ends, so a menu sits just under it. */
function menuTop(editor: Editor): number {
  try {
    return editor.view.coordsAtPos(editor.state.selection.to).bottom - editor.view.dom.getBoundingClientRect().top
  } catch {
    return 0 // no layout to measure
  }
}

const menuClass =
  'absolute start-0 z-30 flex flex-wrap gap-1 rounded-lg border border-aura-border bg-white p-1 shadow-lg dark:bg-aura-surface'
const menuButton =
  'cursor-pointer rounded-md border-0 bg-transparent px-2 py-1 text-xs font-medium text-aura-primary hover:bg-aura-primary-soft'

type Props = {
  ref?: Ref<SectionEditorHandle>
  /** The body with its formatting. */
  content: RichNode
  editable: boolean
  /** Accessible name of the text box. */
  label: string
  /** Shown after the first paragraph; empty for none. */
  marker: string
  onChange: (content: RichNode) => void
  /** An AI action picked for the selected text. The menu shows only while the text is editable. */
  onPassageAction: (action: PassageAction, selection: PassageSelection) => void
  preview?: Preview | null
}

export function SectionEditor({ ref, content, editable, label, marker, onChange, onPassageAction, preview = null }: Props) {
  const t = useT(APP_ID)
  const [menu, setMenu] = useState<Menu>({ selection: null, top: 0 })
  const [zoom, setZoom] = useState(100)
  const editor = useEditor({
    extensions: editorExtensions(marker),
    content,
    editable,
    injectCSS: false,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        class: 'section-prose min-h-[60vh] whitespace-pre-wrap break-words p-4',
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getJSON() as RichNode),
    // A new object each time, so the toolbar's pressed states follow the caret.
    onTransaction: ({ editor: current }) => {
      const selection = selectedPassage(current)
      setMenu({ selection, top: selection ? menuTop(current) : 0 })
    },
  })

  // When React reconnects effects (Suspense, Activity) after Tiptap destroyed the editor, one render and one
  // round of effects see it gone (null, or no schema) before the new one arrives.
  const live = Boolean(editor?.schema)

  useEffect(() => {
    if (!editor?.schema) return
    editor.setEditable(editable, false)
  }, [editor, editable])

  // The body changed outside the editor (Ask AI, discard): load it. Typing already matches, so the caret stays.
  useEffect(() => {
    if (!editor?.schema) return
    if (editor.schema.nodeFromJSON(content).eq(editor.state.doc)) return
    editor.commands.setContent(content, { emitUpdate: false })
  }, [editor, content])

  useEffect(() => {
    if (!editor?.schema) return
    editor.view.dispatch(editor.state.tr.setMeta(previewKey, { preview }))
  }, [editor, preview])

  useImperativeHandle(
    ref,
    () => ({
      applyPassage(mode, selection, text) {
        const texts = readTexts(editor)
        if (passageText(texts, selection.start, selection.end) !== selection.text) return false
        const blocks = textBlocks(editor.state.doc)
        const at = (point: PassageSelection['start']) => blocks[point.paragraph]!.pos + 1 + point.offset
        const { schema, doc, tr } = editor.state
        const added = Fragment.from(
          splitParagraphs(text).map((part) => schema.nodes.paragraph!.create(null, schema.text(part))),
        )
        if (mode === 'insert') tr.insert(doc.resolve(at(selection.end)).after(1), added)
        // Open at both ends: the first and last new paragraphs join the text around the selection.
        else tr.replaceRange(at(selection.start), at(selection.end), new Slice(added, 1, 1))
        editor.view.dispatch(tr)
        return true
      },
      load(html) {
        editor.commands.setContent(html, { emitUpdate: true })
      },
      content: () => editor.getJSON() as RichNode,
    }),
    [editor],
  )

  const words = live ? readTexts(editor).join(' ').split(/\s+/).filter(Boolean).length : 0
  return (
    <div className="rounded-md border border-aura-border">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-center gap-1 rounded-t-md border-b border-aura-border bg-white px-3 py-2 text-xs dark:bg-aura-surface">
        {editable && live ? <EditorToolbar editor={editor} zoom={zoom} onZoom={setZoom} /> : null}
        {!editable ? <span className="text-aura-muted">{t('editor.readOnly')}</span> : null}
        <span className="ms-auto text-aura-muted">{t('editor.words', { n: words })}</span>
      </div>
      <div className="rounded-b-md bg-gray-100 px-4 py-px dark:bg-aura-hover">
        <div className="mx-auto my-6 max-w-[816px] bg-white px-10 py-12 shadow-lg dark:bg-aura-surface" style={{ zoom: zoom / 100 }}>
          <div className="relative">
            <EditorContent editor={editor} />
            {menu.selection && editable && !preview ? (
              <div role="toolbar" aria-label={t('selection.menuLabel')} className={menuClass + ' mt-1'} style={{ top: menu.top }}>
                {PASSAGE_ACTIONS.map((action) => (
                  <button
                    key={action}
                    type="button"
                    className={menuButton}
                    // Keeps the text selected while the button is pressed.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onPassageAction(action, menu.selection!)}
                  >
                    {t(`selection.${action}`)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
