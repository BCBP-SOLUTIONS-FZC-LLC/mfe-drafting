import type { Editor } from '@tiptap/core'
import type { ReactNode } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'

export const ZOOMS = [75, 90, 100, 110, 125, 150]

const button = 'cursor-pointer rounded-md border-0 px-2 py-1 text-sm disabled:cursor-default disabled:opacity-40 '

function Tool({ label, active, onClick, disabled, children }: { label: string; active?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      className={button + (active ? 'bg-[#8b5cf6] text-white' : 'bg-transparent text-aura-text hover:bg-aura-hover')}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

const Divider = () => <span aria-hidden className="mx-1 h-5 w-px bg-aura-border" />

type Props = {
  editor: Editor
  zoom: number
  onZoom: (zoom: number) => void
}

/** The editor's fixed toolbar. */
export function EditorToolbar({ editor, zoom, onZoom }: Props) {
  const t = useT(APP_ID)
  const chain = () => editor.chain().focus()
  const step = (by: number) => onZoom(ZOOMS[ZOOMS.indexOf(zoom) + by]!)
  const heading = [1, 2, 3].find((level) => editor.isActive('heading', { level })) ?? 0
  const marks = [
    ['bold', <b key="b">B</b>, () => chain().toggleBold().run()],
    ['italic', <i key="i">I</i>, () => chain().toggleItalic().run()],
    ['strike', <s key="s">S</s>, () => chain().toggleStrike().run()],
    ['underline', <u key="u">U</u>, () => chain().toggleUnderline().run()],
    ['highlight', <mark key="h">A</mark>, () => chain().toggleHighlight().run()],
  ] as const
  const lists = [
    ['bulletList', '•≡', () => chain().toggleBulletList().run()],
    ['orderedList', '1≡', () => chain().toggleOrderedList().run()],
  ] as const
  const alignments = [
    ['left', '⇤'],
    ['center', '↔'],
    ['right', '⇥'],
    ['justify', '☰'],
  ] as const

  return (
    <>
      <Tool label={t('editor.undo')} onClick={() => chain().undo().run()}>↶</Tool>
      <Tool label={t('editor.redo')} onClick={() => chain().redo().run()}>↷</Tool>
      <Divider />
      <Tool label={t('editor.zoomOut')} disabled={zoom === ZOOMS[0]} onClick={() => step(-1)}>−</Tool>
          <span className="min-w-12 text-center text-xs text-aura-muted">{t('editor.zoom', { n: zoom })}</span>
          <Tool label={t('editor.zoomIn')} disabled={zoom === ZOOMS.at(-1)} onClick={() => step(1)}>+</Tool>
          <Divider />
          <select
            aria-label={t('editor.style')}
            className="rounded-md border border-aura-border bg-transparent px-1 py-1 text-xs text-aura-text"
            value={heading}
            onChange={(event) => {
              const level = Number(event.target.value) as 0 | 1 | 2 | 3
              if (level) chain().setHeading({ level }).run()
              else chain().setParagraph().run()
            }}
          >
            {[0, 1, 2, 3].map((level) => (
              <option key={level} value={level}>
                {level ? t('editor.heading', { n: level }) : t('editor.paragraph')}
              </option>
            ))}
          </select>
      {lists.map(([name, glyph, run]) => (
        <Tool key={name} label={t(`editor.${name}`)} active={editor.isActive(name)} onClick={run}>{glyph}</Tool>
      ))}
      <Divider />
      {marks.map(([name, glyph, run]) => (
        <Tool key={name} label={t(`editor.${name}`)} active={editor.isActive(name)} onClick={run}>{glyph}</Tool>
      ))}
          <Divider />
          {alignments.map(([name, glyph]) => (
            <Tool key={name} label={t(`editor.align.${name}`)} active={editor.isActive({ textAlign: name })} onClick={() => chain().setTextAlign(name).run()}>
              {glyph}
            </Tool>
          ))}
          <Divider />
          <Tool label={t('editor.table')} onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>▦</Tool>
    </>
  )
}
