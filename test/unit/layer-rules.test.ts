// @vitest-environment node
// CLAUDE.md "Layers": src/app -> presentation -> application -> domain; infrastructure implements the domain
// contracts and the application ports; shared depends on nothing of ours. There is no arch-lint yet, so this
// scans every import under src/ and holds the rule in CI. Each rule is also proven on a probe.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '..', '..', 'src')
type Layer = 'app' | 'presentation' | 'application' | 'domain' | 'infrastructure' | 'shared'

/** What each layer may import from our own code (itself always allowed). */
const ALLOWED: Record<Layer, Layer[]> = {
  domain: [],
  application: ['domain'],
  infrastructure: ['domain', 'application', 'shared'],
  shared: [],
  presentation: ['domain', 'application', 'shared'],
  app: ['presentation', 'application', 'domain', 'infrastructure', 'shared'],
}

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [join(dir, e.name)] : [],
  )

const layerOf = (file: string): Layer | undefined => relative(src, file).split('/')[0] as Layer | undefined
const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g

function importsOf(code: string): string[] {
  return [...code.matchAll(IMPORT)].map((m) => m[1]!)
}

function violations(file: string, code: string): string[] {
  const from = layerOf(file)
  if (!from || !(from in ALLOWED)) return []
  return importsOf(code).flatMap((spec) => {
    if (!spec.startsWith('.')) return []
    const to = layerOf(resolve(dirname(file), spec))
    if (!to || to === from || !(to in ALLOWED) || ALLOWED[from].includes(to)) return []
    return [`${relative(src, file)} (${from}) imports ${spec} (${to})`]
  })
}

describe('layer dependency rules', () => {
  const files = walk(src)

  it('reads every layer (the guard is not vacuous)', () => {
    expect(new Set(files.map(layerOf))).toEqual(new Set(['app', 'presentation', 'application', 'domain', 'infrastructure', 'shared']))
  })

  it('no import under src/ points the wrong way', () => {
    expect(files.flatMap((f) => violations(f, readFileSync(f, 'utf8')))).toEqual([])
  })

  it('domain and application import no React, router or browser-bound SDK runtime', () => {
    const bad = files
      .filter((f) => ['domain', 'application'].includes(layerOf(f)!))
      .flatMap((f) =>
        importsOf(readFileSync(f, 'utf8'))
          .filter((s) => s === 'react' || s === 'react-dom' || s.startsWith('react-router') || s.endsWith('/react') || /frontend-sdk\/(http|storage|config)$/.test(s))
          .map((s) => `${relative(src, f)} imports ${s}`),
      )
    expect(bad).toEqual([])
  })

  it('presentation never imports infrastructure (pages use useDependencies())', () => {
    const bad = files.filter((f) => layerOf(f) === 'presentation').flatMap((f) => violations(f, readFileSync(f, 'utf8')).filter((v) => v.includes('(infrastructure)')))
    expect(bad).toEqual([])
  })

  it('catches each wrong direction (the check itself works)', () => {
    const at = (p: string) => join(src, p)
    expect(violations(at('domain/rules/x.ts'), `import { a } from '../../infrastructure/fixtures/runs'`)).toHaveLength(1)
    expect(violations(at('application/use-cases/x.ts'), `import { a } from '../../presentation/pages/AskPage'`)).toHaveLength(1)
    expect(violations(at('presentation/pages/X.tsx'), `import { a } from '../../infrastructure/api/runs.http'`)).toHaveLength(1)
    expect(violations(at('shared/ui/x.ts'), `import { a } from '../../domain/entities/run'`)).toHaveLength(1)
    expect(violations(at('infrastructure/api/x.ts'), `import { a } from '../../presentation/pages/AskPage'`)).toHaveLength(1)
    expect(violations(at('presentation/pages/X.tsx'), `import type { a } from '../../domain/entities/run'`)).toEqual([])
    expect(violations(at('app/providers/x.ts'), `import { a } from '../../infrastructure/api/runs.http'`)).toEqual([])
  })
})
