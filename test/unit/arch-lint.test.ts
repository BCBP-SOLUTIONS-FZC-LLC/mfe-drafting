// @vitest-environment node
// The architecture lint (.dependency-cruiser.cjs, `npm run arch-lint`): each rule is proven to fire on a copy of src/
// with probe files added, so the component map is enforced, not only declared.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..')
const SDK = '@bcbp-solutions-fzc-llc/frontend-sdk'

interface Violation {
  from: string
  to: string
  rule: { name: string }
}

/** Runs the real config over `dir` and returns its violations. */
function archLint(dir: string): Violation[] {
  let out: string
  try {
    out = execFileSync(process.execPath, [join(root, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'), 'src', '--config', join(dir, 'arch-lint.cjs'), '--output-type', 'json'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (error) {
    out = (error as { stdout: string }).stdout // violations exit non-zero; the report is still on stdout
  }
  return (JSON.parse(out) as { summary: { violations: Violation[] } }).summary.violations
}

let project: string
const write = (path: string, code: string) => {
  mkdirSync(dirname(join(project, path)), { recursive: true })
  writeFileSync(join(project, path), code)
}

describe('arch-lint', () => {
  beforeAll(() => {
    project = mkdtempSync(join(tmpdir(), 'mfe-drafting-arch-lint-'))
    cpSync(join(root, 'src'), join(project, 'src'), { recursive: true })
    cpSync(join(root, 'tsconfig.json'), join(project, 'tsconfig.json'))
    symlinkSync(join(root, 'node_modules'), join(project, 'node_modules'), 'dir')
    // The real config; node_modules is a symlink here, so keep resolved paths under the project.
    writeFileSync(join(project, 'arch-lint.cjs'), `const real = require(${JSON.stringify(join(root, '.dependency-cruiser.cjs'))})\nmodule.exports = { ...real, options: { ...real.options, preserveSymlinks: true } }\n`)
  })
  afterAll(() => rmSync(project, { recursive: true, force: true }))

  it('passes the real src/', () => {
    expect(archLint(project)).toEqual([])
  })

  describe('with probes', () => {
    let found: string[]
    beforeAll(() => {
      write('src/domain/probe.ts', `import { useState } from 'react'\nimport { fixtureRuns } from '../infrastructure/fixtures/runs'\nimport { createApiClient } from '${SDK}/http'\nexport const p = [useState, fixtureRuns, createApiClient]\n`)
      write('src/application/probe.ts', `import AskPage from '../presentation/pages/AskPage'\nimport { useT } from '${SDK}/react'\nexport const p = [AskPage, useT]\n`)
      write('src/presentation/pages/Probe.tsx', `import { fixtureRuns } from '../../infrastructure/fixtures/runs'\nimport { createApiClient } from '${SDK}/http'\nimport { storage } from '${SDK}/storage'\nexport const p = [fixtureRuns, createApiClient, storage]\n`)
      write('src/presentation/features/probeApp.ts', `import { createDependencies } from '../../app/providers/dependencies'\nexport const p = createDependencies\n`)
      write('src/infrastructure/api/probe.ts', `import AskPage from '../../presentation/pages/AskPage'\nexport const p = AskPage\n`)
      write('src/shared/ui/probe.ts', `import { RUN_STATUSES } from '../../domain/entities/drafting'\nexport const p = RUN_STATUSES\n`)
      write('src/session/probe.ts', `import { RUN_STATUSES } from '../domain/entities/drafting'\nexport const p = RUN_STATUSES\n`)
      write('src/domain/cycleA.ts', `import { b } from './cycleB'\nexport const a = () => b\n`)
      write('src/domain/cycleB.ts', `import { a } from './cycleA'\nexport const b = () => a\n`)
      write('src/domain/missing.ts', `import { x } from './nowhere'\nexport const m = x\n`)
      // allowed: a use case with a domain import, an SDK port type and the SDK's id helper
      write('src/application/use-cases/ok.ts', `import { newRequestId } from '${SDK}/core'\nimport type { ApiClient } from '${SDK}/http'\nimport { RUN_STATUSES } from '../../domain/entities/drafting'\nexport const ok = (c: ApiClient) => [c, RUN_STATUSES, newRequestId()]\n`)
      found = archLint(project).map((v) => `${v.rule.name}: ${v.from} → ${v.to.replace(/^node_modules\/(@bcbp-solutions-fzc-llc\/frontend-sdk\/dist\/[^/]+|[^/]+).*/, '$1')}`)
    })

    it('domain: no React, no other component, no SDK runtime (types only, besides /problem)', () => {
      expect(found).toEqual(expect.arrayContaining([
        'not-in-allowed: src/domain/probe.ts → react',
        'not-in-allowed: src/domain/probe.ts → src/infrastructure/fixtures/runs.ts',
        'not-in-allowed: src/domain/probe.ts → @bcbp-solutions-fzc-llc/frontend-sdk/dist/http',
      ]))
    })

    it('application: never presentation, never the SDK React hooks', () => {
      expect(found).toEqual(expect.arrayContaining([
        'not-in-allowed: src/application/probe.ts → src/presentation/pages/AskPage.tsx',
        'not-in-allowed: src/application/probe.ts → @bcbp-solutions-fzc-llc/frontend-sdk/dist/react',
      ]))
    })

    it('pages: never infrastructure, the SDK HTTP client or storage', () => {
      expect(found).toEqual(expect.arrayContaining([
        'not-in-allowed: src/presentation/pages/Probe.tsx → src/infrastructure/fixtures/runs.ts',
        'not-in-allowed: src/presentation/pages/Probe.tsx → @bcbp-solutions-fzc-llc/frontend-sdk/dist/http',
        'not-in-allowed: src/presentation/pages/Probe.tsx → @bcbp-solutions-fzc-llc/frontend-sdk/dist/storage',
      ]))
    })

    it('presentation: never the composition root', () => {
      expect(found).toContain('not-in-allowed: src/presentation/features/probeApp.ts → src/app/providers/dependencies.ts')
    })

    it('infrastructure: never presentation', () => {
      expect(found).toContain('not-in-allowed: src/infrastructure/api/probe.ts → src/presentation/pages/AskPage.tsx')
    })

    it('shared: depends on nothing of ours', () => {
      expect(found).toContain('not-in-allowed: src/shared/ui/probe.ts → src/domain/entities/drafting.ts')
    })

    it('a file in no component fails', () => {
      expect(found).toContain('not-in-allowed: src/session/probe.ts → src/domain/entities/drafting.ts')
    })

    it('cycles and unresolvable imports fail', () => {
      expect(found).toEqual(expect.arrayContaining([
        'no-circular: src/domain/cycleA.ts → src/domain/cycleB.ts',
        'not-to-unresolvable: src/domain/missing.ts → ./nowhere',
      ]))
    })

    it('allows a use case with domain imports, SDK port types and the id helper', () => {
      expect(found.filter((v) => v.includes('src/application/use-cases/ok.ts'))).toEqual([])
    })
  })
})
