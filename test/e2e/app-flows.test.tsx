import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import type { DraftingAppProps } from '../../src/App'

function renderEmbedded(path: string, props: DraftingAppProps = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/t/:slug/drafting/*" element={<App {...props} />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('drafting app flows', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it(
    'shows overview, opens section workspace draft, and Ask AI',
    () => {
      const onLogout = vi.fn()
      renderEmbedded('/t/demo/drafting', {
        userLabel: 'draft.admin@bcbp.example',
        onLogout,
      })

      expect(screen.getByRole('button', { name: /Drafting/i })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('link', { name: /Section workspace/i }))
      expect(
        screen.getByRole('heading', { name: /Drafting\s+Section workspace/ }),
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save Draft' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
      expect(screen.getByRole('heading', { name: 'AI Assistant' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Close' }))

      fireEvent.click(screen.getByRole('button', { name: 'Simulate Version Conflict' }))
      expect(screen.getByRole('heading', { name: 'Version Conflict' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Discard Mine' }))
      expect(screen.getByText(/Local draft discarded/)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
      expect(onLogout).toHaveBeenCalled()
    },
    15_000,
  )

  it('supports review mode decision submit', () => {
    renderEmbedded('/t/demo/drafting/sections/sec-methodology?mode=review')
    expect(screen.getByText(/Completeness/)).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Approve'))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Decision' }))
    expect(screen.getByText(/Review decision submitted: Approve/)).toBeInTheDocument()
  })

  it('approves and signs with MFA', () => {
    renderEmbedded('/t/demo/drafting/approve/apr-tech-1')
    expect(screen.getByRole('heading', { name: /Drafting\s+Approve & sign/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Sign' }))
    expect(screen.getByRole('heading', { name: 'Identity Verification Required' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Verify With MFA' }))
    expect(screen.getByText(/Approval signed after MFA/)).toBeInTheDocument()
  })

  it('runs generation outline approval flow', () => {
    renderEmbedded('/t/demo/drafting/generate/gen-tech-1')
    expect(screen.getByText(/Awaiting Outline Approval|Overall Progress|Generation Paused/)).toBeInTheDocument()
    const approve = screen.queryByRole('button', { name: 'Approve' })
    if (approve) {
      fireEvent.click(approve)
      expect(screen.getByText(/Outline approved/)).toBeInTheDocument()
    }
  })
})
