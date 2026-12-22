// The Section body with its formatting, as a plain tree (the editor's JSON shape). Nothing here is HTML.

export type RichMark = { type: string; attrs?: Record<string, unknown> }

export type RichNode = {
  type: string
  attrs?: Record<string, unknown>
  marks?: RichMark[]
  content?: RichNode[]
  text?: string
}

/** The blocks that hold text. Their order is the paragraph numbering a selection uses. */
export const TEXT_BLOCKS = ['paragraph', 'heading', 'codeBlock']

export const paragraphNode = (text: string): RichNode => ({
  type: 'paragraph',
  content: text ? [{ type: 'text', text }] : [],
})

export const docFromParagraphs = (paragraphs: readonly string[]): RichNode => ({
  type: 'doc',
  content: (paragraphs.length ? paragraphs : ['']).map(paragraphNode),
})

const textOf = (node: RichNode): string => node.text ?? (node.content ?? []).map(textOf).join('')

/** The text of every text block, in document order: what the AI and the passage rules read. */
export function blockTexts(node: RichNode): string[] {
  if (TEXT_BLOCKS.includes(node.type)) return [textOf(node)]
  return (node.content ?? []).flatMap(blockTexts)
}
