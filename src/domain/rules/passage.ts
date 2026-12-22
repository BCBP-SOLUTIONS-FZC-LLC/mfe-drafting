// A passage the author selected in the Section text, and how it travels to the AI.
export type TextPoint = { paragraph: number; offset: number }
export type PassageSelection = { start: TextPoint; end: TextPoint; text: string }

export const PASSAGE_ACTIONS = ['ask', 'rewrite', 'shorten', 'expand', 'custom'] as const
export type PassageAction = (typeof PASSAGE_ACTIONS)[number]

export function passageText(paragraphs: readonly string[], start: TextPoint, end: TextPoint): string {
  return paragraphs
    .slice(start.paragraph, end.paragraph + 1)
    .map((text, i) => {
      const n = start.paragraph + i
      return text.slice(n === start.paragraph ? start.offset : 0, n === end.paragraph ? end.offset : text.length)
    })
    .join('\n\n')
}

/**
 * What R&G is sent. It has no route that rewrites a passage, so the passage travels inside the question (R-2)
 * or the section draft instruction (R-3).
 */
export function passagePrompt(action: PassageAction, instruction: string, passage: string): string {
  const task =
    action === 'ask' ? 'The question is about this passage:' : 'Apply the instruction to this passage only. Return only the new passage:'
  return `${instruction}\n\n${task}\n"""\n${passage}\n"""`
}
