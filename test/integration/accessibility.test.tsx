// axe-core over every screen this remote owns: overview, section workspace (draft and review), Ask AI, approve & sign,
// the generation dashboard, and the not-found / error states. Colour contrast needs real layout, which happy-dom does
// not compute, so that rule is left to the browser suite (test/browser).
import { render, screen, waitFor } from '@testing-library/react'
import axe from 'axe-core'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../src/app/App'

async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/drafting/*" element={<App />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** Wait until the page has settled: its main region shows text and no loading state remains. */
async function settled() {
  const [main] = await screen.findAllByRole('main')
  await waitFor(() => {
    expect(main.textContent?.trim()).not.toBe('')
    expect(main.textContent).not.toMatch(/loading/i)
    expect(document.querySelector('[aria-busy="true"]')).toBeNull()
  })
}

describe('accessibility (axe)', () => {
  it.each([
    ['overview', '/drafting'],
    ['section workspace (draft)', '/drafting/sections/sec-methodology?mode=draft'],
    ['section workspace (review)', '/drafting/sections/sec-methodology?mode=review'],
    ['section workspace, a section with no draft', '/drafting/sections/sec-exec'],
    ['Ask AI', '/drafting/ask'],
    ['approve & sign', '/drafting/approve/apr-tech-1'],
    ['generation dashboard', '/drafting/generate/gen-tech-1'],
    ['generation dashboard, finished (sections tab)', '/drafting/generate/gen-finished?tab=sections'],
    ['generation dashboard, quota notice', '/drafting/generate/gen-quota'],
  ])('%s has no violations', async (_name, path) => {
    renderAt(path)
    await settled()
    expect(await violations()).toEqual([])
  })

  it.each([
    ['unknown section', '/drafting/sections/missing-section'],
    ['unknown approval', '/drafting/approve/missing-approval'],
    ['unknown generation', '/drafting/generate/nope'],
  ])('the %s state has no violations', async (_name, path) => {
    renderAt(path)
    await settled()
    expect(await violations()).toEqual([])
  })
})
