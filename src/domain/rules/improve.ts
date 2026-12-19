import type { ReviewComment } from '../entities/drafting'
import { MAX_PROMPT, type ReviewContext } from '../entities/generation'

/**
 * "Improve with instruction" on a Section with no artefact version goes to R-3, which has no field for the
 * current text: the instruction becomes `user_prompt` with the text quoted under it. The prompt is capped at
 * MAX_PROMPT; when quoting would exceed it, only the instruction is sent and `quoted` is false so the UI can say so.
 */
export function buildImprovePrompt(
  instruction: string,
  currentText: string,
  limit: number = MAX_PROMPT,
): { prompt: string; quoted: boolean } {
  const text = currentText.trim()
  if (!text) return { prompt: instruction, quoted: false }
  const prompt = `${instruction}\n\nCurrent text:\n"""\n${text}\n"""`
  return prompt.length <= limit ? { prompt, quoted: true } : { prompt: instruction, quoted: false }
}

/**
 * A-6 `review_context` from Tender's comments on the Section: the open ones only, since resolved comments no
 * longer ask for a change. ASSUMED shape (the swagger leaves it a free object; LLD OQ-68, LLM-FE-Q1).
 */
export function buildReviewContext(comments: readonly ReviewComment[]): ReviewContext {
  return { comments: comments.filter((c) => c.status === 'open').map((c) => ({ author: c.author, body: c.body, at: c.at })) }
}

/** Whether the text holds a NUL character, which R&G's content check rejects. */
export const hasNul = (value: string): boolean => value.includes('\u0000')
