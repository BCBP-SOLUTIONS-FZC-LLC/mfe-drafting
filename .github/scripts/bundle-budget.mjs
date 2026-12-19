#!/usr/bin/env node
// Fails the build when the shipped bundle outgrows its budget (gzip -9, as served compressed).
// Run after `npm run build`; `npm run budget` locally. Raise a limit on purpose, in the same pull request as the
// growth, with the reason in the CHANGELOG.
//
// Two things ship: the remote the shell loads (remoteEntry.js and the chunks next to it, in dist/ itself) and the
// standalone page (index.html and /assets/). The remote is the one every tenant pays for inside the shell.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'

const DIST = 'dist'
const KB = 1024
/** Limits, about 15-20% over the size on 2026-12-19 (remote entry 6 KB, remote JS 91 KB, standalone entry 204 KB, JS+CSS 210 KB, largest 67 KB, fonts 288 KB). */
export const BUDGET = {
  /** remoteEntry.js: the container the shell fetches first and revalidates every time. */
  remoteEntry: 8 * KB,
  /** Every JS file of the remote (gzip). */
  remote: 110 * KB,
  /** The scripts and styles index.html loads before anything else (standalone page). */
  entry: 245 * KB,
  /** Every JS and CSS file under /assets/ (gzip). */
  total: 255 * KB,
  /** Any single JS or CSS file (gzip). */
  largest: 82 * KB,
  /** Fonts and images under /assets/ (bytes on disk; already compressed formats). */
  media: 345 * KB,
}

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
const gz = (f) => gzipSync(readFileSync(f), { level: 9 }).length
const kb = (n) => `${(n / KB).toFixed(1)} KB`

const remoteJs = readdirSync(DIST).filter((f) => /\.js$/.test(f))
const files = walk(join(DIST, 'assets'))
const code = files.filter((f) => /\.(js|css)$/.test(f)).map((f) => ({ f, size: gz(f) }))
const html = readFileSync(join(DIST, 'index.html'), 'utf8')
const entryFiles = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => join(DIST, m[1]))
const largest = code.reduce((a, b) => (b.size > a.size ? b : a), { f: '-', size: 0 })

const measured = {
  remoteEntry: gz(join(DIST, 'remoteEntry.js')),
  remote: remoteJs.reduce((a, f) => a + gz(join(DIST, f)), 0),
  entry: entryFiles.reduce((a, f) => a + gz(f), 0),
  total: code.reduce((a, c) => a + c.size, 0),
  largest: largest.size,
  media: files.filter((f) => /\.(woff2?|jpe?g|png|webp|avif|gif|svg)$/.test(f)).reduce((a, f) => a + statSync(f).size, 0),
}

let failed = false
for (const key of Object.keys(BUDGET)) {
  const over = measured[key] > BUDGET[key]
  failed ||= over
  const note = key === 'largest' ? ` (${relative(DIST, largest.f)})` : ''
  console.log(`${over ? '✗' : '✓'} ${key.padEnd(11)} ${kb(measured[key]).padStart(10)} / ${kb(BUDGET[key])}${note}`)
  if (over) console.log(`::error title=Bundle budget::${key} is ${kb(measured[key])}, over its ${kb(BUDGET[key])} budget${note}`)
}
if (entryFiles.length === 0) {
  console.log('::error title=Bundle budget::index.html loads no /assets/ script; run npm run build first')
  failed = true
}
process.exit(failed ? 1 : 0)
