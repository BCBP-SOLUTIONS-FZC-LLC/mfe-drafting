import { render, renderHook, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import {
  RUN_FAILURE_REASONS,
  RUN_STATUSES,
  SECTION_STATES,
  type GenerationJob,
  type RunFailureReason,
} from '../../src/domain/entities/drafting'
import { FixtureDraftingRepository } from '../../src/infrastructure/fixtures/draftingRepository'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { useDraftingAccess } from '../../src/presentation/features/useDraftingAccess'
import { startPlatform } from '../fixtures/platform'

const job = (over: Partial<GenerationJob> = {}): GenerationJob => ({
  id: 'gen-x',
  title: 'Test Run',
  status: 'generating',
  progress: 50,
  currentStage: 'stage2',
  outline: { state: 'approved', version: 3, sections: [{ ref: 'a', type: 'technical_approach' }] },
  sections: [{ id: 'x1', name: 'One', state: 'generating', progress: 50 }],
  ...over,
})

class OneJob extends FixtureDraftingRepository {
  private readonly j: GenerationJob
  constructor(j: GenerationJob) {
    super()
    this.j = j
  }
  override currentJob(id: string) {
    return id === this.j.id ? this.j : super.currentJob(id)
  }
  override currentJobs() {
    return [this.j, ...super.currentJobs()]
  }
}

function open(j: GenerationJob, path = `/drafting/generate/${j.id}`) {
  return render(
    <DependenciesProvider value={createDependencies({ drafting: new OneJob(j) })}>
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
    open(job({ status }))
    expect(await screen.findByText(note)).toBeInTheDocument()
  })

  it('shows generating progress as "N of M sections" with the stage label', async () => {
    open(
      job({
        sections: [
          { id: 'a', name: 'A', state: 'complete', evidenceTier: 'SUPPORTED' },
          { id: 'b', name: 'B', state: 'generating', progress: 10 },
        ],
      }),
    )
    expect(await screen.findByText('Generating — 1 of 2 sections')).toBeInTheDocument()
    expect(screen.getByText('Current Stage: Remaining sections')).toBeInTheDocument()
  })

  it('shows the outline version, its expiry and the section types while awaiting approval', async () => {
    open(job({ status: 'awaiting_outline_approval', outline: { state: 'ready', version: 4, gateExpiresAt: '2030-01-15T00:00:00.000Z', sections: [{ ref: 'a', type: 'delivery_plan' }, { ref: 'b', type: 'risk_matrix' }] } }))
    expect(await screen.findByText(/Outline version 4 · Expires .*2030/)).toBeInTheDocument()
    expect(screen.getByText('Delivery plan')).toBeInTheDocument()
    expect(screen.getByText('Risk matrix')).toBeInTheDocument()
  })

  it('shows an outline with no expiry, and a gate that has already expired as 0 days left', async () => {
    const a = open(job({ status: 'awaiting_outline_approval', outline: { state: 'ready', version: 1, sections: [] } }))
    expect(await screen.findByText('Outline version 1')).toBeInTheDocument()
    a.unmount()
    open(job({ status: 'awaiting_outline_approval', outline: { state: 'ready', version: 1, gateExpiresAt: '2000-01-01T00:00:00.000Z', sections: [] } }))
    expect(await screen.findByText(/\(0 days left\)/)).toBeInTheDocument()
  })

  it('approving the outline starts generation', async () => {
    render(
      <MemoryRouter initialEntries={['/drafting/generate/gen-tech-1']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }))
    expect(screen.getByText(/Outline approved/)).toBeInTheDocument()
    expect(await screen.findByText('Overall Progress')).toBeInTheDocument()
    expect(screen.getByText('Generating — 2 of 6 sections')).toBeInTheDocument()
  })

  it.each(RUN_FAILURE_REASONS)('explains a failed run: %s', async (reason: RunFailureReason) => {
    open(job({ status: 'failed', failureReason: reason }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/\w/)
    expect(screen.getByText('Sections that finished stay readable.')).toBeInTheDocument()
  })

  it('shows a cancelled run without a reason', async () => {
    open(job({ status: 'cancelled' }))
    expect(await screen.findByText('Sections that finished stay readable.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('pauses for the quota with the billing prompt, but only tells a suspended workspace to wait', async () => {
    const a = open(job({ status: 'suspended', failureReason: 'quota_exhausted' }))
    expect(await screen.findByText('Token Quota Reached')).toBeInTheDocument()
    a.unmount()
    open(job({ status: 'suspended', failureReason: 'tenant_suspended' }))
    expect(await screen.findByText(/workspace suspended/)).toBeInTheDocument()
    expect(screen.queryByText('Token Quota Reached')).not.toBeInTheDocument()
  })

  it('shows each section state with its own note, and a tier only on a complete section', async () => {
    open(
      job({
        status: 'complete',
        sections: [
          { id: 'p', name: 'Pending One', state: 'pending' },
          { id: 'g', name: 'Generating One', state: 'generating', progress: 20 },
          { id: 'c', name: 'Complete One', state: 'complete', evidenceTier: 'PARTIAL', flaggedForReview: true },
          { id: 'n', name: 'Complete Ungraded', state: 'complete' },
          { id: 'a', name: 'Gap One', state: 'gap', gapReason: 'insufficient_twice' },
          { id: 'u', name: 'Gap No Reason', state: 'gap' },
          { id: 'f', name: 'Failed One', state: 'failed', failureReason: 'inference_unavailable' },
          { id: 'i', name: 'Failed No Reason', state: 'failed' },
        ],
      }),
    )
    expect(await screen.findByText('Pending One')).toBeInTheDocument()
    expect(screen.getByText('Partly supported')).toBeInTheDocument()
    expect(screen.getByText('Flagged for review')).toBeInTheDocument()
    expect(screen.getByText(/the sources stayed insufficient \(insufficient_twice\)/)).toBeInTheDocument()
    expect(screen.getByText('The AI service was unavailable.')).toBeInTheDocument()
    expect(screen.getByText('Something went wrong.')).toBeInTheDocument()
    for (const label of ['Pending', 'Generating', 'Complete', 'Gap', 'Failed']) expect(screen.getAllByText(label).length).toBeGreaterThan(0)
  })

  it('labels other jobs with the run status', async () => {
    open(job({ id: 'gen-x', status: 'cancelled' }), '/drafting/generate/gen-tech-1')
    expect(await screen.findByRole('link', { name: 'Test Run (Cancelled)' })).toBeInTheDocument()
  })

  it('opens the fixture run with a gap and a failed section', async () => {
    render(
      <MemoryRouter initialEntries={['/drafting/generate/gen-finished']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Complete — unapproved')).toBeInTheDocument()
    expect(screen.getByText(/the sources stayed insufficient/)).toBeInTheDocument()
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
