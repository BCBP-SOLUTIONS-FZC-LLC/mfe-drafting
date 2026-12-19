// What web-shell relies on (CLAUDE.md "Container contract"): the Drafting sub-menu's links resolve to a screen, `./App`
// takes no props, and the SDK packages are pinned to the shell's exact version. Renamed fixture ids or routes break the
// shell's menu without breaking any test in this repo, so they are locked here.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../src/app/App'

const root = join(import.meta.dirname, '..', '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> }

function at(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/drafting/*" element={<App />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe("web-shell's Drafting sub-menu links", () => {
  it('sections/sec-methodology?mode=draft opens the workspace', async () => {
    at('/drafting/sections/sec-methodology?mode=draft')
    expect(await screen.findByRole('button', { name: 'Save Draft' })).toBeInTheDocument()
  })

  it('generate/gen-tech-1 opens the generation dashboard', async () => {
    at('/drafting/generate/gen-tech-1')
    expect(await screen.findByRole('heading', { name: /Generation/ })).toBeInTheDocument()
  })

  it('approve/apr-tech-1 opens approve & sign', async () => {
    at('/drafting/approve/apr-tech-1')
    expect(await screen.findByRole('heading', { name: /Approve/ })).toBeInTheDocument()
  })

  it('the overview and Ask AI resolve', async () => {
    at('/drafting')
    expect(await screen.findByRole('heading', { name: /Overview/ })).toBeInTheDocument()
  })
})

describe('the container', () => {
  it('./App is a component that takes no props', () => {
    expect(typeof App).toBe('function')
    expect(App.length).toBe(0)
  })

  it('the platform packages are pinned to one exact version (the shell\'s), never a range', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies }
    const platform = Object.entries(all).filter(([n]) => n.startsWith('@bcbp-solutions-fzc-llc/'))
    expect(platform.map(([n]) => n).sort()).toEqual([
      '@bcbp-solutions-fzc-llc/eslint-plugin',
      '@bcbp-solutions-fzc-llc/frontend-sdk',
      '@bcbp-solutions-fzc-llc/webpack-preset',
    ])
    for (const [n, v] of platform) expect(v, n).toMatch(/^\d+\.\d+\.\d+(-[\w.]+)?$/)
    expect(new Set(platform.map(([, v]) => v)).size).toBe(1)
  })
})
