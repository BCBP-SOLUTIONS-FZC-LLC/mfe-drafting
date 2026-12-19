import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompletenessLine, EligibilityNotice, EvidenceBadge, QualityNotice, RefusalCard } from '../../../src/presentation/components/drafting/Evidence'
import { ProblemNotice } from '../../../src/presentation/components/drafting/ProblemNotice'
import { startPlatform } from '../../fixtures/platform'

let platform: ReturnType<typeof startPlatform>
beforeEach(() => {
  platform = startPlatform()
})
afterEach(() => vi.restoreAllMocks())

const tree = (ui: ReactElement) => (
  <platform.Wrapper>
    <MemoryRouter>{ui}</MemoryRouter>
  </platform.Wrapper>
)
const wrap = (ui: ReactElement) => {
  const r = render(tree(ui))
  return { ...r, again: (next: ReactElement) => r.rerender(tree(next)) }
}

describe('EvidenceBadge', () => {
  it('shows the tier label, and a fraction (never a percentage) in its popover', async () => {
    wrap(<EvidenceBadge tier="PARTIAL" groundedness={{ supported: 11, unsupported: 1, miscited: 0, gaps: 0 }} />)
    expect(screen.getByText('Partly supported')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('status')).toHaveTextContent('11 of 12 claims supported')
    expect(screen.getByRole('status').textContent).not.toContain('%')
    await userEvent.click(screen.getByRole('button'))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('is a plain label without groundedness, and for Not graded', () => {
    const { again } = wrap(<EvidenceBadge tier="SUPPORTED" />)
    expect(screen.queryByRole('button')).toBeNull()
    again(<EvidenceBadge tier="NOT_COMPUTED" groundedness={{ supported: 0, unsupported: 0, miscited: 0, gaps: 0 }} />)
    expect(screen.getByText('Not graded')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('QualityNotice, EligibilityNotice, CompletenessLine, RefusalCard', () => {
  it('lists each fallback, and shows nothing without markers', () => {
    const { container, again } = wrap(<QualityNotice markers={[]} />)
    expect(container).toBeEmptyDOMElement()
    again(<QualityNotice markers={[{ stage: 'rerank', reason: 'x', appliedFallback: 'fused_order' }, { stage: 'zz', reason: 'y', appliedFallback: 'zz' }]} />)
    expect(screen.getByText('Ran with reduced quality')).toBeInTheDocument()
    expect(screen.getByText('Sources were not re-ranked for relevance')).toBeInTheDocument()
    expect(screen.getByText('A step ran in a reduced mode')).toBeInTheDocument()
  })

  it('says a clamped request ran in assisted mode, with a reason or a default', () => {
    const { container, again } = wrap(<EligibilityNotice clamped={false} />)
    expect(container).toBeEmptyDOMElement()
    again(<EligibilityNotice clamped clampReason="profile_withholds_unattended_completion" />)
    expect(screen.getByText('Generated in assisted mode: profile_withholds_unattended_completion')).toBeInTheDocument()
    again(<EligibilityNotice clamped />)
    expect(screen.getByText(/Generated in assisted mode: this section only allows/)).toBeInTheDocument()
  })

  it('words completeness and lists the missed points', () => {
    const { again } = wrap(<CompletenessLine verdict="partial" missedItems={['Describe the transition plan']} />)
    expect(screen.getByText('Some required points missed')).toBeInTheDocument()
    expect(screen.getByText('Describe the transition plan')).toBeInTheDocument()
    again(<CompletenessLine verdict="not_computed" />)
    expect(screen.getByText('Not checked')).toBeInTheDocument()
  })

  it('shows the refusal without a tier, with its actions', () => {
    wrap(
      <RefusalCard foundAction={<button>See what was found</button>}>
        <button>Rephrase</button>
      </RefusalCard>,
    )
    expect(screen.getByText("There isn't enough in the sources to answer this")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'See what was found' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rephrase' })).toBeInTheDocument()
    expect(screen.queryByText('Supported')).toBeNull()
  })
})

describe('ProblemNotice', () => {
  const problem = (status: number, errorCode: string, over: object = {}) =>
    new ProblemError({ type: 'x', title: 'T', status, errorCode, traceId: 'tr-1', extensions: {}, ...over }, { requestId: 'rq-1' })

  it('shows the sentence by code, retries, and copies ids only', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true })
    const retry = vi.fn()
    wrap(<ProblemNotice error={problem(503, 'INFERENCE_UNAVAILABLE')} onRetry={retry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('The AI service is unavailable. Try again shortly.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Copy details' }))
    expect(write).toHaveBeenCalledWith('code: INFERENCE_UNAVAILABLE\ntrace: tr-1\nrequest: rq-1')
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('survives a refused clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('no')) }, configurable: true })
    wrap(<ProblemNotice error={problem(500, 'INTERNAL_ERROR')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy details' }))
    expect(screen.getByRole('button', { name: 'Copy details' })).toBeInTheDocument()
  })

  it('offers Reload for a moved-on conflict, and the access note on a tender', async () => {
    const reload = vi.fn()
    const { again } = wrap(<ProblemNotice error={problem(409, 'OPTIMISTIC_LOCK_CONFLICT')} onReload={reload} />)
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(reload).toHaveBeenCalled()
    again(<ProblemNotice error={problem(404, 'COLLECTION_NOT_FOUND')} context={{ onTender: true }} />)
    expect(screen.getByText("AI isn't available to you on this tender's documents.")).toBeInTheDocument()
    expect(screen.getByText('Access changes can take a minute to apply.')).toBeInTheDocument()
  })

  it('shows the missing documents with links only when the tender is known', () => {
    const err = problem(422, 'REQUIRED_INPUT_MISSING', { extensions: { missingRoles: ['project_manager'] } })
    const { again } = wrap(<ProblemNotice error={err} />)
    expect(screen.getByText('Missing documents for this section: project_manager')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Upload documents' })).toBeNull()
    again(<ProblemNotice error={err} tenderId="t1" />)
    expect(screen.getByRole('button', { name: 'Upload documents' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'See gaps' })).toBeInTheDocument()
  })

  it('shows the quota notice, the Retry-After wait and the upgrade hint', () => {
    const quota = new ProblemError({ type: 'x', title: 'T', status: 429, errorCode: 'QUOTA_EXHAUSTED', extensions: {} }, { retryAfterSeconds: 90 })
    const { again } = wrap(<ProblemNotice error={quota} />)
    expect(screen.getByText('Your workspace has used its AI tokens for this period.')).toBeInTheDocument()
    expect(screen.getByText('Try again in 90 seconds.')).toBeInTheDocument()
    again(<ProblemNotice error={problem(403, 'PLAN_NOT_RECOGNISED')} />)
    expect(screen.getByText('Upgrade your plan to use whole-document regeneration.')).toBeInTheDocument()
  })
})
