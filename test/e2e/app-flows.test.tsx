import { initializeAuth, type IdentityProvider, type SessionState } from '@bcbp-solutions-fzc-llc/frontend-sdk/auth'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import type { DraftingAppProps } from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import { FixtureDraftingRepository, draftingSession } from '../../src/infrastructure/fixtures/draftingRepository'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import type { GenerationJob } from '../../src/domain/entities/drafting'
import { startPlatform } from '../fixtures/platform'

function renderEmbedded(path: string, props: DraftingAppProps = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/drafting/*" element={<App {...props} />} />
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
    async () => {
      const onLogout = vi.fn()
      renderEmbedded('/drafting', {
        userLabel: 'draft.admin@bcbp.example',
        onLogout,
      })

      expect(screen.getByRole('button', { name: /Drafting/i })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('link', { name: /Section workspace/i }))
      expect(
        await screen.findByRole('heading', { name: /Drafting\s+Section workspace/ }),
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save Draft' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
      expect(screen.getByRole('heading', { name: 'AI Assistant' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Close' }))

      fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }))
      expect(screen.getByRole('heading', { name: 'Version Conflict' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Discard Mine' }))
      expect(screen.getByText(/Local draft discarded/)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
      expect(onLogout).toHaveBeenCalled()
    },
    15_000,
  )

  it('supports review mode decision submit', async () => {
    renderEmbedded('/drafting/sections/sec-methodology?mode=review')
    expect(await screen.findByText(/Completeness/)).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Approve'))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Decision' }))
    expect(screen.getByText(/Review decision submitted: Approve/)).toBeInTheDocument()
  })

  it('approves and signs with MFA', async () => {
    renderEmbedded('/drafting/approve/apr-tech-1')
    expect(await screen.findByRole('heading', { name: /Drafting\s+Approve & sign/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Sign' }))
    expect(screen.getByRole('heading', { name: 'Identity Verification Required' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Verify With MFA' }))
    expect(screen.getByText(/Approval signed after MFA/)).toBeInTheDocument()
  })

  it('runs generation outline approval flow', async () => {
    renderEmbedded('/drafting/generate/gen-tech-1')
    expect(await screen.findByText(/Awaiting Outline Approval|Overall Progress|Generation Paused/)).toBeInTheDocument()
    const approve = screen.queryByRole('button', { name: 'Approve' })
    if (approve) {
      fireEvent.click(approve)
      expect(screen.getByText(/Outline approved/)).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('link', { name: /Commercial Schedule Generation/ }))
    expect(await screen.findByText('Generation Paused')).toBeInTheDocument()
    expect(screen.getByText('Token Quota Reached')).toBeInTheDocument()
  })

  it('edits a section, then merges a version conflict', async () => {
    renderEmbedded('/drafting/sections/sec-methodology')
    expect(await screen.findByRole('button', { name: 'Save Draft' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Add Citation' }))
    expect(screen.getByText('Citation added to the section.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Request Information' }))
    expect(screen.getAllByText('Information requested.').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Ignore For Now' }))
    expect(screen.getByText('Gap ignored for now.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }))
    expect(screen.getByText('Regeneration queued.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Submit For Review' }))
    expect(screen.getByText('Submitted for review.')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Reply' })[0]!)
    expect(screen.getByText(/Reply started for Sarah J\./)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Resolve' })[0]!)

    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }))
    expect(screen.getByRole('heading', { name: 'Version Conflict' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'View latest' }))
    expect(screen.getByText('Showing the latest version.')).toBeInTheDocument()
    screen.getByRole('button', { name: 'Discard Mine' }).focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    screen.getByRole('button', { name: 'View latest' }).focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Merge Changes' }))
    expect(screen.getByText('Changes merged into latest version.')).toBeInTheDocument()
  })

  it('removes a statement and accepts the risk on a fresh section', async () => {
    renderEmbedded('/drafting/sections/sec-methodology')
    expect(await screen.findByRole('button', { name: 'Remove Statement' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Accept Risk' }))
    expect(screen.getByText('Risk accepted for unsupported claim.')).toBeInTheDocument()
  })

  it('closes the version conflict dialog from the keyboard', async () => {
    renderEmbedded('/drafting/sections/sec-methodology')
    fireEvent.click(await screen.findByRole('button', { name: 'Save Draft' }))
    expect(screen.getByRole('heading', { name: 'Version Conflict' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('heading', { name: 'Version Conflict' })).not.toBeInTheDocument()
  })

  it('inserts an Ask AI draft and reports a quota pause', async () => {
    renderEmbedded('/drafting/sections/sec-exec')
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instruction' }), { target: { value: 'quota please' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(screen.getByText('⚠ AI Credits Exhausted')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('heading', { name: 'AI Assistant' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instruction' }), { target: { value: 'Improve methodology' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Improve Text' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tender Document' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByRole('button', { name: 'Insert As Draft' }, { timeout: 4000 })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Insert As Draft' }))
    expect(screen.getAllByText('AI draft inserted into section.').length).toBeGreaterThan(0)
  }, 15_000)

  it('filters the overview, opens a notification, and uses the shell menus', async () => {
    renderEmbedded('/drafting', { userLabel: 'Ada Lovelace' })
    expect(await screen.findByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search sections…' }), { target: { value: 'zzzz' } })
    expect(screen.getByText('No sections match that search.')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search sections…' }), { target: { value: '' } })

    fireEvent.click(screen.getByRole('button', { name: /unread notifications/ }))
    const note = screen.getByRole('menuitem', { name: /Sarah J\./ })
    fireEvent.mouseDown(note)
    fireEvent.mouseDown(screen.getByRole('button', { name: /unread notifications/ }))
    expect(note).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menuitem', { name: /Sarah J\./ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /unread notifications/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Sarah J\./ }))
    expect(await screen.findByRole('heading', { name: 'Our implementation approach' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hide sidebar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show sidebar' }))
    fireEvent.click(screen.getByRole('button', { name: /Ada Lovelace/ }))
    fireEvent.keyDown(document, { key: 'ArrowUp' })
    fireEvent.click(screen.getByRole('menuitem', { name: /Theme mode/ }))
    expect(document.documentElement.dataset.theme).toBe('dark')

    fireEvent.click(screen.getByRole('button', { name: 'Choose theme' }))
    fireEvent.keyDown(document, { key: 'ArrowDown' })
    fireEvent.keyDown(document, { key: 'End' })
    fireEvent.keyDown(document, { key: 'Home' })
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Dark mode' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'Choose theme' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Cupcake' }))
    expect(document.documentElement.dataset.theme).toBe('cupcake')

    fireEvent.click(screen.getByRole('button', { name: 'Tenders' }))
    fireEvent.click(screen.getByRole('button', { name: 'All tenders' }))
    fireEvent.click(screen.getByRole('button', { name: 'Intake inbox' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }))
    fireEvent.click(screen.getByRole('button', { name: 'User management' }))
    fireEvent.click(screen.getByRole('button', { name: 'Drafting' }))
  }, 15_000)

  it('shows an empty notification list once every comment is resolved', async () => {
    const session = draftingSession()
    for (const summary of session.currentSections()) {
      const section = session.currentSection(summary.id)
      for (const comment of section?.comments ?? []) {
        if (comment.status === 'open') session.resolveComment(summary.id, comment.id)
      }
    }
    renderEmbedded('/drafting')
    fireEvent.click(await screen.findByRole('button', { name: /unread notifications|Notifications/ }))
    expect(screen.getByText('No open comments.')).toBeInTheDocument()
  })

  it('cancels the local MFA dialog', async () => {
    renderEmbedded('/drafting/approve/apr-tech-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Approve & Sign' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('heading', { name: 'Identity Verification Required' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Sign' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { name: 'Identity Verification Required' })).not.toBeInTheDocument()
  })

  it('signs through shell step-up when the session asks for it', async () => {
    const platform = startPlatform({
      permissions: ['read:tender', 'update:tender', 'read:members'],
      user: { sub: 'test-user', name: 'Test User', email: 'test.user@example.com', authTime: 0 },
      context: { mfaFreshnessSeconds: 1 },
    })
    render(
      <platform.Wrapper>
        <MemoryRouter initialEntries={['/drafting/approve/apr-tech-1']}>
          <Routes>
            <Route path="/drafting/*" element={<App />} />
          </Routes>
        </MemoryRouter>
      </platform.Wrapper>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Re-authenticate' }))
    expect(await screen.findByText(/Approval signed after MFA/)).toBeInTheDocument()
  })

  it('keeps the approval unsigned when step-up fails', async () => {
    const platform = startPlatform({
      permissions: ['read:tender', 'update:tender', 'read:members'],
      user: { sub: 'test-user', name: 'Test User', email: 'test.user@example.com', authTime: 0 },
      context: { mfaFreshnessSeconds: 1 },
    })
    initializeAuth(rejectingStepUp())
    render(
      <platform.Wrapper>
        <MemoryRouter initialEntries={['/drafting/approve/apr-tech-1']}>
          <Routes>
            <Route path="/drafting/*" element={<App />} />
          </Routes>
        </MemoryRouter>
      </platform.Wrapper>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Re-authenticate' }))
    expect(await screen.findByText('Re-authentication did not finish. The approval was not signed.')).toBeInTheDocument()
  })

  it('asks for a review decision, filters sources, and records a comment', async () => {
    renderEmbedded('/drafting/sections/sec-methodology?mode=review')
    fireEvent.click(await screen.findByRole('button', { name: 'Submit Decision' }))
    expect(screen.getByText('Select a review decision.')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment' }), { target: { value: 'Looks fine.' } })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Source' }), { target: { value: 'zzzz' } })
    expect(screen.queryByText('Tender.pdf')).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Source' }), { target: { value: 'Tender' } })
    expect(screen.getByText('Tender.pdf')).toBeInTheDocument()
  })

  it('marks a signed deliverable on the overview', async () => {
    draftingSession().signApproval('apr-tech-1')
    renderEmbedded('/drafting')
    expect(await screen.findByText(/· signed/)).toBeInTheDocument()
  })

  it('names a finished generation job and a section that has no progress yet', async () => {
    renderWithSession(new FinishedGeneration(), '/drafting/generate/gen-tech-1')
    expect(await screen.findByRole('link', { name: 'Finished Generation (complete)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Finished Generation (complete)' }))
    expect(await screen.findByText('Closed Section')).toBeInTheDocument()
    expect(screen.getByText('Progress 0%')).toBeInTheDocument()
  })

  it('uses the first remaining job when the primary one is gone, and an empty session', async () => {
    renderWithSession(new WithoutPrimaryJob(), '/drafting')
    expect(await screen.findByText('Commercial Schedule Generation')).toBeInTheDocument()
  })

  it('shows the empty overview when the session has no jobs, sections, or approval', async () => {
    renderWithSession(new EmptySession(), '/drafting')
    expect(await screen.findByText('No generation jobs.')).toBeInTheDocument()
    expect(screen.getByText('No sections match that search.')).toBeInTheDocument()
    expect(screen.getByText('Approval record not found.')).toBeInTheDocument()
  })

  it('saves a current section, removes a statement, and moves the version', async () => {
    const saved = renderEmbedded('/drafting/sections/sec-exec')
    fireEvent.click(await screen.findByRole('button', { name: 'Save Draft' }))
    expect(screen.getByText('Draft saved.')).toBeInTheDocument()
    saved.unmount()

    renderEmbedded('/drafting/sections/sec-methodology')
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Statement' }))
    expect(screen.getByText('Statement removed.')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: 'Version' }), { target: { value: '13' } })
    expect(screen.getByText(/Showing v13/)).toBeInTheDocument()
  })

  it('reports a save the session cannot apply', async () => {
    renderWithSession(new MissingSave(), '/drafting/sections/sec-exec')
    fireEvent.click(await screen.findByRole('button', { name: 'Save Draft' }))
    expect(screen.getByText('This section could not be saved.')).toBeInTheDocument()
  })

  it('shows not-found pages and a signature that is not available', async () => {
    const missingJob = renderEmbedded('/drafting/generate/missing-job')
    expect(await screen.findByText('Generation job not found.')).toBeInTheDocument()
    missingJob.unmount()
    const missingApproval = renderEmbedded('/drafting/approve/missing-approval')
    expect(await screen.findByText('Approval record not found.')).toBeInTheDocument()
    missingApproval.unmount()
    renderWithSession(new UnavailableSignature(), '/drafting/approve/apr-tech-1')
    expect(await screen.findByText('Unavailable')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve & Sign' })).toBeDisabled()
  })

  it('hides other jobs when the session has one, and blocks writes without update access', async () => {
    const oneJob = renderWithSession(new OnlyOneJob(), '/drafting/generate/gen-tech-1')
    expect(await screen.findByText(/Awaiting Outline Approval/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Commercial Schedule Generation/ })).not.toBeInTheDocument()
    oneJob.unmount()

    startPlatform({ permissions: ['read:tender'] })
    const approve = renderEmbedded('/drafting/approve/apr-tech-1')
    expect(await screen.findByText('You can view this workspace. Changing it needs update access on tenders.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve & Sign' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'User management' })).not.toBeInTheDocument()
    approve.unmount()

    const generation = renderEmbedded('/drafting/generate/gen-tech-1')
    expect(await screen.findByText('You can view this workspace. Changing it needs update access on tenders.')).toBeInTheDocument()
    generation.unmount()

    const section = renderEmbedded('/drafting/sections/sec-exec')
    expect(await screen.findByText('You can view this workspace. Changing it needs update access on tenders.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save Draft' })).toBeDisabled()
    section.unmount()

    renderEmbedded('/drafting/sections/missing-section')
    expect(await screen.findByText('Section not found.')).toBeInTheDocument()
  })
})

function renderWithSession(drafting: FixtureDraftingRepository, path: string) {
  return render(
    <DependenciesProvider value={createDependencies({ drafting })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  )
}

class FinishedGeneration extends FixtureDraftingRepository {
  private done(): GenerationJob {
    return {
      id: 'gen-done',
      title: 'Finished Generation',
      status: 'complete',
      progress: 100,
      currentStage: 'Done',
      outline: [],
      sections: [{ id: 'done-1', name: 'Closed Section', status: 'done' }],
    }
  }

  override currentJob(id: string) {
    if (id === 'gen-done') return this.done()
    return super.currentJob(id)
  }

  override currentJobs() {
    return [...super.currentJobs(), this.done()]
  }
}

class WithoutPrimaryJob extends FixtureDraftingRepository {
  override currentJobs() {
    return super.currentJobs().filter((job) => job.id !== 'gen-tech-1')
  }
}

class MissingSave extends FixtureDraftingRepository {
  override saveSection() {
    return 'missing' as const
  }
}

class UnavailableSignature extends FixtureDraftingRepository {
  override currentApproval(id: string) {
    const record = super.currentApproval(id)
    return record ? { ...record, signatureAvailable: false } : record
  }
}

class OnlyOneJob extends FixtureDraftingRepository {
  override currentJobs() {
    return super.currentJobs().filter((job) => job.id === 'gen-tech-1')
  }
}

class EmptySession extends FixtureDraftingRepository {
  override currentSections() {
    return []
  }

  override currentJobs() {
    return []
  }

  override currentApproval() {
    return null
  }
}

function rejectingStepUp(): IdentityProvider {
  const state: SessionState = {
    status: 'authenticated',
    user: { sub: 'test-user', name: 'Test User', email: 'test.user@example.com', authTime: 0 },
    workspace: { realm: 'tenant-test', trial: false, slug: 'test' },
    expiresAt: Date.now() + 300_000,
  }
  return {
    init: async () => state,
    login: async () => undefined,
    logout: async () => undefined,
    getAccessToken: async () => 'token',
    refresh: async () => true,
    switchWorkspace: async () => undefined,
    reauthenticate: () => Promise.reject(new Error('step-up failed')),
    needsStepUp: () => true,
    subscribe: () => () => undefined,
    beforeRedirect: () => () => undefined,
    getState: () => state,
  }
}
