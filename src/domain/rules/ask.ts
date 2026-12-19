import type { PriorRefinement, VerdictFrame } from '../entities/generation'
import { MAX_QUERY, type SearchRefinement } from '../entities/search'

// Rules for the C18 prompt field, the refinement choice and the answer's citations (LLM spec §5.2, §6 C18).

export type PromptProblem = 'empty' | 'nul' | 'tooLong'

/** The question or search box: not blank, no NUL character, at most 4,000 characters. */
export function validatePrompt(text: string): PromptProblem | null {
  if (text.includes('\u0000')) return 'nul'
  if (!text.trim()) return 'empty'
  return text.length > MAX_QUERY ? 'tooLong' : null
}

/** What the user did with the last refinement, as R&G wants it on the next request. */
export type RefinementChoice = { refinement: SearchRefinement; discarded: boolean }

/**
 * `discarded`: "Search for your words instead". `edited`: the next query is not the one R&G refined.
 * `accepted`: the same query again, leaving the refinement in place.
 */
export function priorRefinementFor(choice: RefinementChoice | undefined, nextQuery: string): PriorRefinement | undefined {
  if (!choice) return undefined
  const action = choice.discarded ? 'discarded' : nextQuery.trim() === choice.refinement.originalQuery.trim() ? 'accepted' : 'edited'
  return { refinementId: choice.refinement.refinementId, action }
}

const MARKERS = /(\s?)\[(c-\d+)\]/g

/** Chunk ids an answer rests on: the marker map in marker order, then any a claim cites that no marker names. */
export function citedChunkIds(v: Pick<VerdictFrame, 'citationMap' | 'citations'>): readonly string[] {
  const ids: string[] = []
  const add = (id: string) => {
    if (!ids.includes(id)) ids.push(id)
  }
  Object.entries(v.citationMap ?? {})
    .sort(([a], [b]) => Number(a.slice(2)) - Number(b.slice(2)))
    .forEach(([, id]) => add(id))
  for (const c of v.citations) {
    if (c.outcome === 'unsupported' || c.outcome === 'gap') continue
    ;(c.outcome === 'miscited' && c.correctedChunkIds?.length ? c.correctedChunkIds : c.citedChunkIds).forEach(add)
  }
  return ids
}

/**
 * Renumbers `[c-07]` markers as `[1]`, `[2]` in order of first use, so the copied text lines up with its source
 * list. A marker the map cannot resolve is dropped. `order` is the chunk id behind each number.
 */
export function numberCitations(text: string, citationMap: Readonly<Record<string, string>> | undefined, extraIds: readonly string[] = []) {
  const order: string[] = []
  const numbered = text.replace(MARKERS, (_m, space: string, marker: string) => {
    const id = citationMap?.[marker]
    if (!id) return ''
    if (!order.includes(id)) order.push(id)
    return `${space}[${order.indexOf(id) + 1}]`
  })
  extraIds.forEach((id) => {
    if (!order.includes(id)) order.push(id)
  })
  return { text: numbered, order }
}
