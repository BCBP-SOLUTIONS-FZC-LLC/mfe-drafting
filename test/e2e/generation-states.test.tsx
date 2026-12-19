import { render, renderHook, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import { RUN_FAILURE_REASONS, RUN_STATUSES, SECTION_STATES, type RunFailureReason } from '../../src/domain/entities/drafting'
import type { Run, RunSection } from '../../src/domain/entities/run'
import { FIXTURE_RUNS, fixtureRuns } from '../../src/infrastructure/fixtures/runs'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { useDraftingAccess } from '../../src/presentation/features/useDraftingAccess'
import { startPlatform } from '../fixtures/platform'

const run = (over: Partial<Run> = {}): Run => ({
  generationId: 'gen-x',
  artefactId: 'art-1',
  status: 'generating',
  currentStage: 'stage2',
  progress: { total: 2, complete: 1, gap: 0, failed: 0 },
  outline: { state: 'approved', version: 3, sections: [{ ref: 'a', type: 'technical_approach' }] },
  sections: [],
  establishedFacts: {},
  coherence: { verdict: 'not_computed' },
  scopeNarrowed: false,
  origin: 'original',
  ...over,
})
const sec = (ref: string, over: Partial<RunSection> = {}): RunSection => ({ ref, sectionId: `id-${ref}`, state: 'pending', flaggedForReview: false, ...over })

function open(r: Run, path = `/drafting/tenders/tender-1/generations/${r.generationId}`) {
  return render(
    <DependenciesProvider value={createDependencies({ runs: fixtureRuns([r, ...FIXTURE_RUNS]) })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  )
}

describe('the run and section vocabularies', () => {
  it('have the eight run statuses, the five section states and the nine failure reasons of the contract', () => {
    expect(RUN_STATUSES).toHaveLength(8)
    expect(SECTION_STATES).toEqual(['pending', 'generating', 'complete', 'gap', 'failed'])
    expect(RUN_FAILURE_REASONS).toHaveLength(9)
  })
})

describe('generation dashboard', () => {
  it.each([
    ['pending', 'The run is queued.'],
    ['outline_building', 'The outline is being prepared.'],
    ['complete', 'Review each section in the workspace. Nothing is approved yet.'],
  ] as const)('explains a %s run', async (status, note) => {
    open(run({ status }))
    expect(await screen.findByText(note)).toBeInTheDocument()
  })

  it('shows generating progress as "N of M sections" with the stage label', async () => {
    open(run({ sections: [sec('a', { state: 'complete' }), sec('b', { state: 'generating' })] }))
    expect(await screen.findByText('Generating — 1 of 2 sections')).toBeInTheDocument()
    expect(screen.getByText('Stage: Remaining sections')).toBeInTheDocument()
    expect(screen.getByText('1 of 2 sections · 0 gaps · 0 failed')).toBeInTheDocument()
  })

  it('shows the outline version, its expiry and the section types while awaiting approval', async () => {
    open(
      run({
        status: 'awaiting_outline_approval',
        outline: { state: 'ready', version: 4, readyAt: '2030-01-10T00:00:00.000Z', gateExpiresAt: '2030-01-15T00:00:00.000Z', sections: [{ ref: 'a', type: 'delivery_plan' }, { ref: 'b', type: 'risk_matrix' }] },
      }),
    )
    expect(await screen.findByText(/Outline version 4 · Ready .*2030.* · Expires .*2030/)).toBeInTheDocument()
    expect(screen.getByText(/Outline ready for review \(expires .*2030/)).toBeInTheDocument()
    expect(screen.getByText('Delivery plan')).toBeInTheDocument()
    expect(screen.getByText('Risk matrix')).toBeInTheDocument()
  })

  it('shows an outline with no expiry, and a gate that has already closed', async () => {
    const a = open(run({ status: 'awaiting_outline_approval', outline: { state: 'ready', version: 1, sections: [] } }))
    expect(await screen.findByText('Outline version 1')).toBeInTheDocument()
    expect(screen.getByText('Outline ready for review')).toBeInTheDocument()
    a.unmount()
    open(run({ status: 'awaiting_outline_approval', outline: { state: 'ready', version: 1, gateExpiresAt: '2000-01-01T00:00:00.000Z', sections: [] } }))
    expect(await screen.findByText('The approval window has closed')).toBeInTheDocument()
  })

  it('approving the outline starts generation', async () => {
    render(
      <MemoryRouter initialEntries={['/drafting/tenders/tender-1/generations/gen-tech-1']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Approve outline' }))
    expect(await screen.findByText(/Generating — 0 of 5 sections/)).toBeInTheDocument()
  })

  it.each(RUN_FAILURE_REASONS)('explains a failed run: %s', async (reason: RunFailureReason) => {
    open(run({ status: 'failed', failureReason: reason }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/\w/)
    expect(screen.getByText('Sections that finished stay readable.')).toBeInTheDocument()
  })

  it('shows a cancelled run without a reason', async () => {
    open(run({ status: 'cancelled' }))
    expect(await screen.findByText('Sections that finished stay readable.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pauses for the quota with the billing prompt, but only tells a suspended workspace to wait', async () => {
    const a = open(run({ status: 'suspended', failureReason: 'quota_exhausted' }))
    expect(await screen.findByText('Paused — token quota used up')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
    a.unmount()
    open(run({ status: 'suspended', failureReason: 'tenant_suspended' }))
    expect(await screen.findByText('Paused — workspace suspended')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeInTheDocument()
  })

  it('shows each section state with its own note, and a tier only on a complete section', async () => {
    open(
      run({
        status: 'complete',
        sections: [
          sec('p', { state: 'pending' }),
          sec('g', { state: 'generating' }),
          sec('c', { state: 'complete', evidenceTier: 'PARTIAL', flaggedForReview: true, sectionVersionNo: 1 }),
          sec('n', { state: 'complete' }),
          sec('a', { state: 'gap', gapReason: 'insufficient_twice' }),
          sec('u', { state: 'gap' }),
          sec('f', { state: 'failed', failureReason: 'inference_unavailable' }),
          sec('i', { state: 'failed' }),
        ],
      }),
      '/drafting/tenders/tender-1/generations/gen-x?tab=sections',
    )
    expect(await screen.findByText('Partly supported')).toBeInTheDocument()
    expect(screen.getByText('Not graded')).toBeInTheDocument()
    expect(screen.getByText('Flagged for review')).toBeInTheDocument()
    expect(screen.getByText(/the sources stayed insufficient \(insufficient_twice\)/)).toBeInTheDocument()
    expect(screen.getByText('The AI service was unavailable')).toBeInTheDocument()
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    for (const label of ['Pending', 'Generating', 'Complete', 'Gap', 'Failed']) expect(screen.getAllByText(label).length).toBeGreaterThan(0)
  })

  it('opens the fixture run with a gap and a failed section', async () => {
    render(
      <MemoryRouter initialEntries={['/drafting/generate/gen-finished?tab=sections']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText(/Complete — unapproved/)).toBeInTheDocument()
    expect(screen.getByText(/the sources stayed insufficient/)).toBeInTheDocument()
  })

  it('sends the old generate/:jobId link to the new route, and says so for a job that is not there', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/drafting/generate/gen-quota']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Paused — token quota used up')).toBeInTheDocument()
    unmount()
    render(
      <MemoryRouter initialEntries={['/drafting/generate/nope']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Generation job not found.')).toBeInTheDocument()
  })
})

describe('evidence on the other screens', () => {
  const embedded = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )

  it('shows a tier, never a letter grade, on a section and on the approval', async () => {
    const a = embedded('/drafting/sections/sec-methodology')
    // A Section with no AI provenance is human-written: "Not graded", never green.
    expect(await screen.findAllByText('Not graded')).not.toHaveLength(0)
    expect(screen.queryByText(/Grade [ABC]/)).not.toBeInTheDocument()
    a.unmount()
    embedded('/drafting/approve/apr-tech-1')
    expect((await screen.findAllByText('Supported')).length).toBeGreaterThan(0)
  })

  it('ranks sources instead of grading them', async () => {
    embedded('/drafting/sections/sec-methodology')
    expect(await screen.findByText('Rank 1')).toBeInTheDocument()
    expect(screen.getByText('Rank 2')).toBeInTheDocument()
  })

  it('shows the run status, not a tier, on the overview', async () => {
    embedded('/drafting')
    expect(await screen.findByText('Outline ready for review')).toBeInTheDocument()
    expect(screen.getByText('Foundation sections')).toBeInTheDocument()
  })
})

describe('who may write (use:ai-drafting, C-7)', () => {
  const access = (permissions: string[], readOnly = false) => {
    const platform = startPlatform({ permissions: permissions as never, ...(readOnly ? { context: { readOnly: true } } : {}) })
    return renderHook(() => useDraftingAccess(), { wrapper: platform.Wrapper }).result.current.canWrite
  }

  it('lets any member with use:ai-drafting write', () => {
    expect(access(['read:tender', 'use:ai-drafting'])).toBe(true)
  })
  it('does not let update:tender alone write (the shell grants use:ai-drafting to every role)', () => {
    expect(access(['read:tender', 'update:tender'])).toBe(false)
  })
  it('does not let a reader write', () => {
    expect(access(['read:tender'])).toBe(false)
  })
  it('never writes in a read-only workspace', () => {
    expect(access(['read:tender', 'use:ai-drafting', 'update:tender'], true)).toBe(false)
  })
})
