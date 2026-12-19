// @vitest-environment node
// No hard-coded user-facing text in what renders (CLAUDE.md: "Every UI string is a key in en.json"; constitution
// Internationalization). The syntax tree finds JSX text, braced string children, read attributes and DOM text.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

// Text the guard accepts as it is: the brand (not translated), typography, the breadcrumb chevron and the "v" of a version number.
const BRAND = new Set(['BCBP', 'BCBP SOLUTIONS', '‹', '›', '|', '·', '—', '&gt;', 'v'])
/** A catalogue key (such as a `title` prop that carries one), not text. */
const KEY = /^[a-z][A-Za-z]*(\.[A-Za-z0-9]+)+$/
/** Attributes whose value a person reads or hears. */
const READ_ATTRIBUTES = /^(aria-(label|description|roledescription|placeholder|valuetext)|alt|title|placeholder|label)$/
const words = (text: string) => /[A-Za-z]/.test(text) && !BRAND.has(text.trim()) && !KEY.test(text.trim())

/** User-facing literals in a .ts/.tsx source, found through the TypeScript syntax tree. */
function literals(fileName: string, source: string): string[] {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: string[] = []
  const visit = (node: ts.Node): void => {
    // JSX text, however it is laid out (several lines, next to child elements)
    if (ts.isJsxText(node)) found.push(node.text.replace(/\s+/g, ' ').trim())
    // a string in braces as a child: <p>{'Sign in'}</p>
    else if (ts.isJsxExpression(node) && ts.isJsxElement(node.parent) && node.expression && ts.isStringLiteralLike(node.expression)) found.push(node.expression.text)
    // a read attribute with a literal: aria-label="…", alt={'…'}
    else if (ts.isJsxAttribute(node) && READ_ATTRIBUTES.test(node.name.getText(file)) && node.initializer) {
      const init = node.initializer
      if (ts.isStringLiteral(init)) found.push(init.text)
      else if (ts.isJsxExpression(init) && init.expression && ts.isStringLiteralLike(init.expression)) found.push(init.expression.text)
    }
    // text assigned to the DOM: el.textContent = '…'
    else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(node.left) && ['textContent', 'innerText'].includes(node.left.name.text) && ts.isStringLiteralLike(node.right)) found.push(node.right.text)
    ts.forEachChild(node, visit)
  }
  visit(file)
  return found.filter(words)
}

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  )
}

describe('no hard-coded user-facing text', () => {
  const root = join(import.meta.dirname, '..', '..', 'src')
  // Everything that renders: presentation/, and app/ (routes, layouts, the standalone bootstrap).
  const presentation = [...files(join(root, 'presentation')), ...files(join(root, 'app'))]

  it.each(presentation.map((f) => [f.slice(root.length + 1), f]))('%s', (_name, file) => {
    expect(literals(file, readFileSync(file, 'utf8'))).toEqual([])
  })

  it('catches each kind of literal (probe)', () => {
    const probe = `export const P = () => (
      <section aria-roledescription="carousel" aria-label={'Highlights'}>
        <p>
          We couldn't sign you in. <a href="/x">Try again</a>
        </p>
        <span>{'Sign in'}</span>
        <h1 title="session.ended.title">BCBP</h1>
      </section>
    )
    el.textContent = 'Unavailable'`
    expect(literals('probe.tsx', probe)).toEqual(['carousel', 'Highlights', "We couldn't sign you in.", 'Try again', 'Sign in', 'Unavailable'])
  })
})
