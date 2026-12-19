// @vitest-environment node
// CLAUDE.md: "Every UI string is a key in src/app/configuration/locales/en.json. No duplicate keys."
// The catalogs are split across the locales folder; a key must be unique within and across the files.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(import.meta.dirname, '..', '..', 'src/app/configuration/locales')
const files = readdirSync(dir).filter((f) => f.endsWith('.json'))

/** Keys in file order, duplicates kept (JSON.parse would hide them). */
const rawKeys = (text: string) => [...text.matchAll(/^\s*"([^"\\]+)"\s*:/gm)].map((m) => m[1]!)

describe('message catalogs', () => {
  it('finds the catalog files', () => expect(files).toContain('en.json'))

  it.each(files)('%s is valid JSON of string values', (f) => {
    const json = JSON.parse(readFileSync(join(dir, f), 'utf8')) as Record<string, unknown>
    for (const [k, v] of Object.entries(json)) expect(typeof v, k).toBe('string')
  })

  it('no duplicate key, in a file or across files', () => {
    const seen = new Map<string, string>()
    const dup: string[] = []
    for (const f of files) {
      for (const k of rawKeys(readFileSync(join(dir, f), 'utf8'))) {
        if (seen.has(k)) dup.push(`${k} (${seen.get(k)} and ${f})`)
        else seen.set(k, f)
      }
    }
    expect(dup).toEqual([])
  })

  it('no empty message', () => {
    const empty = files.flatMap((f) => Object.entries(JSON.parse(readFileSync(join(dir, f), 'utf8')) as Record<string, string>).filter(([, v]) => !v.trim()).map(([k]) => `${f}: ${k}`))
    expect(empty).toEqual([])
  })
})
