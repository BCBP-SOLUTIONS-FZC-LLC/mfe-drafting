// A small word diff for "this version against the one before" (C9c). Pure: no UI, no I/O.

export type DiffSegment = { text: string; changed: boolean }
export type SideBySide = { before: DiffSegment[]; after: DiffSegment[] }

/** Above this many token pairs the exact diff is skipped and the two texts are shown as wholly different. */
const MAX_CELLS = 4_000_000

const tokens = (s: string): string[] => s.split(/(\s+)/).filter((x) => x !== '')

function push(out: DiffSegment[], text: string, changed: boolean) {
  const last = out[out.length - 1]
  if (last && last.changed === changed) last.text += text
  else out.push({ text, changed })
}

/**
 * Word-level diff by longest common subsequence. `before` marks the words that were removed, `after` the words
 * that were added; whitespace stays with whichever side it belongs to. Adjacent pieces of the same kind merge.
 */
export function diffWords(before: string, after: string): SideBySide {
  const a = tokens(before)
  const b = tokens(after)
  const out: SideBySide = { before: [], after: [] }
  if (a.length * b.length > MAX_CELLS) {
    if (before) push(out.before, before, true)
    if (after) push(out.after, after, true)
    return out
  }
  // lcs[i][j]: length of the common subsequence of a[i..] and b[j..].
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
    }
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(out.before, a[i]!, false)
      push(out.after, b[j]!, false)
      i++
      j++
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) {
      push(out.before, a[i++]!, true)
    } else {
      push(out.after, b[j++]!, true)
    }
  }
  while (i < a.length) push(out.before, a[i++]!, true)
  while (j < b.length) push(out.after, b[j++]!, true)
  return out
}

/** True when the two texts differ at all. */
export const hasChanges = (d: SideBySide): boolean => d.before.some((s) => s.changed) || d.after.some((s) => s.changed)

export type MarkerPart = { text: string; marker?: string }

/** Splits stored text at `[c-NN]` markers; `marker` is `c-NN` for a marker part. */
export function splitMarkers(text: string): MarkerPart[] {
  return text
    .split(/(\[c-\d+\])/)
    .filter((p) => p !== '')
    .map((p) => (/^\[c-\d+\]$/.test(p) ? { text: p, marker: p.slice(1, -1) } : { text: p }))
}
