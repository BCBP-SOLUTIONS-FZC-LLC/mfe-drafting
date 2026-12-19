import { registerNavigator } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies, type Infrastructure } from '../../src/app/providers/dependencies'
import type { Runs } from '../../src/application/ports/runs'
import type { Run } from '../../src/domain/entities/run'
import { fixtureArtefacts } from '../../src/infrastructure/fixtures/artefacts'
import { scriptedRunEvents } from '../../src/infrastructure/fixtures/runEvents'
import { FIXTURE_RUNS, fixtureRuns } from '../../src/infrastructure/fixtures/runs'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { startPlatform } from '../fixtures/platform'
import { problemResponse } from '../fixtures/problems'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'

const problem = (status: number, errorCode: string) => new ProblemError({ type: 'x', title: errorCode, status, errorCode, extensions: {} })
const base = '/drafting/tenders/tender-1/generations'

function Where() {
  const l = useLocation()
  return <output data-testid="where">{`${l.pathname}${l.search}`}</output>
}

function open(path: string, over: Partial<Infrastructure> = {}, wrapper?: (children: React.ReactNode) => React.ReactNode) {
  const tree = (
    <DependenciesProvider value={createDependencies(over)}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
        <Where />
      </MemoryRouter>
    </DependenciesProvider>
  )
  return render(wrapper ? <>{wrapper(tree)}</> : tree)
}

/** The fixture adapter with some routes replaced by a script. */
const scripted = (over: Partial<Runs>, seed: readonly Run[] = FIXTURE_RUNS): Runs => ({ ...fixtureRuns(seed), ...over })

afterEach(() => vi.restoreAllMocks())

describe('C11 header and actions', () => {
  it('shows the status chip, stage, counts, and that leaving is safe', async () => {
    open(`${base}/gen-generating`)
    expect(await screen.findByText('Generating — 1 of 3 sections')).toBeInTheDocument()
    expect(screen.getByText('Stage: Foundation sections')).toBeInTheDocument()
    expect(screen.getByText('1 of 3 sections · 0 gaps · 0 failed')).toBeInTheDocument()
    expect(screen.getByText("You can leave this page — we'll notify you.")).toBeInTheDocument()
  })

  it.each([
    ['gen-pending', 'Queued'],
    ['gen-outline-building', 'Preparing outline'],
    ['gen-extracting', 'Stage: Extracting'],
    ['gen-suspended-tenant', 'Paused — workspace suspended'],
    ['gen-cancelled', 'Cancelled'],
    ['gen-failed', 'Failed — The AI service was unavailable'],
    ['gen-failed-gate', "Failed — The outline wasn't approved within 7 days"],
  ])('renders the %s fixture run', async (id, text) => {
    open(`${base}/${id}`)
    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('says the run is not available for a run R&G does not show this person', async () => {
    open(`${base}/nope`)
    expect(await screen.findByText("This AI content isn't available to you.")).toBeInTheDocument()
  })

  it('shows the clamp notice from the current document version', async () => {
    const reads = fixtureArtefacts()
    open(`${base}/gen-finished`, {
      artefactReads: {
        ...reads,
        get: async (id, o) => {
          const a = await reads.get(id, o)
          return { ...a, currentVersion: { ...a.currentVersion!, eligibility: { clamped: true, clampReason: 'profile_withholds_unattended_completion' } } }
        },
      },
    })
    expect(await screen.findByText('Generated in assisted mode: profile_withholds_unattended_completion')).toBeInTheDocument()
  })

  it('cancels after a confirmation that says completed sections are kept', async () => {
    open(`${base}/gen-generating`)
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel run' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Completed sections will be kept.')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep running' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel run' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel run' }))
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel run' })).not.toBeInTheDocument()
  })

  it('resumes a pause on quota, and offers the upgrade prompt beside it', async () => {
    open(`${base}/gen-quota`)
    expect(await screen.findByText('Paused — token quota used up')).toBeInTheDocument()
    expect(screen.getByText(/Ask your admin to add tokens/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(await screen.findByText(/^Generating — 1 of 3 sections/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeInTheDocument()
  })

  it('tells a person the quota is still used up when resume answers 409', async () => {
    open(`${base}/gen-quota`, { runs: scripted({ resume: async () => Promise.reject(problem(409, 'WORKFLOW_STATE_CONFLICT')) }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Resume' }))
    expect(await screen.findByText("Quota is still used up — the run will resume automatically when it's restored")).toBeInTheDocument()
  })

  it('tells a person their access ended when a gate action answers 404 ARTEFACT_NOT_FOUND', async () => {
    open(`${base}/gen-tech-1`, { runs: scripted({ approveOutline: async () => Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND')) }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Approve outline' }))
    expect(await screen.findByText('You no longer have access to this run')).toBeInTheDocument()
  })

  it('regenerates the whole document from the current version, and opens the new run', async () => {
    const calls: unknown[] = []
    const runs = fixtureRuns()
    open(`${base}/gen-finished`, {
      runs: {
        ...runs,
        regenerateDocument: async (id, body, o) => {
          calls.push({ id, body, key: o.idempotencyKey })
          return runs.regenerateDocument(id, body, o)
        },
      },
    })
    const regenerate = await screen.findByRole('button', { name: 'Regenerate whole document' })
    // The current document version (A-1) arrives after the run: until then there is no base version to send.
    await waitFor(() => expect(regenerate).toBeEnabled())
    fireEvent.click(regenerate)
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(`${base}/gen-regen-1`))
    expect(await screen.findByText('Queued')).toBeInTheDocument()
    expect(calls).toEqual([{ id: 'art-1', body: { baseVersionId: 'av-3' }, key: expect.any(String) }])
  })

  it('shows the upgrade prompt when the plan does not include regeneration (PLAN_NOT_RECOGNISED)', async () => {
    open(`${base}/gen-finished`, { runs: scripted({ regenerateDocument: async () => Promise.reject(problem(403, 'PLAN_NOT_RECOGNISED')) }) })
    const regenerate = await screen.findByRole('button', { name: 'Regenerate whole document' })
    // The current document version (A-1) arrives after the run: until then there is no base version to send.
    await waitFor(() => expect(regenerate).toBeEnabled())
    fireEvent.click(regenerate)
    expect(await screen.findByText("Your plan doesn't include this feature.")).toBeInTheDocument()
  })

  it('cannot regenerate when the current document version could not be read', async () => {
    const reads = fixtureArtefacts()
    open(`${base}/gen-finished`, { artefactReads: { ...reads, get: async (id, o) => ({ ...(await reads.get(id, o)), currentVersion: undefined }) } })
    expect(await screen.findByText(/cannot be regenerated yet/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate whole document' })).toBeDisabled()
  })

  it('degrades when the artefact reads fail: no foundation marker, no regenerate, the run still shows', async () => {
    const fail = () => Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND'))
    open(`${base}/gen-finished?tab=sections`, { artefactReads: { get: fail, listVersions: fail, getVersion: fail, listSections: fail, readSection: fail } })
    expect(await screen.findByText('Complete — unapproved')).toBeInTheDocument()
    expect(screen.queryByText('Foundation')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate whole document' })).toBeDisabled()
  })

  it('sends "Start again" after a failure to the tenders remote (W-1 is Tender\'s)', async () => {
    startPlatform({ workspace: { realm: 'tenant-acme', trial: false, slug: 'acme' } })
    const navigator = vi.fn()
    registerNavigator(navigator)
    open(`${base}/gen-failed`)
    fireEvent.click(await screen.findByRole('button', { name: 'Start again' }))
    expect(navigator).toHaveBeenLastCalledWith('tenders', '/t/acme/tenders/tender-1', undefined)
    expect(screen.getByText('A new run starts from the tender page.')).toBeInTheDocument()
  })

  it('disables every action for a reader and in a read-only workspace', async () => {
    startPlatform({ permissions: ['read:tender'] })
    const a = open(`${base}/gen-generating`)
    expect(await screen.findByRole('button', { name: 'Cancel run' })).toBeDisabled()
    a.unmount()
    const readOnly = startPlatform({ context: { readOnly: true } })
    open(`${base}/gen-quota`, {}, (tree) => <readOnly.Wrapper>{tree}</readOnly.Wrapper>)
    expect(await screen.findByRole('button', { name: 'Resume' })).toBeDisabled()
  })

  it('keeps showing the run, with a notice, when a later read fails', async () => {
    const events = scriptedRunEvents()
    let n = 0
    const base0 = fixtureRuns()
    open(`${base}/gen-generating`, {
      runEvents: events.source,
      runs: {
        ...base0,
        get: async (id, o) => {
          n += 1
          if (n > 1) throw new Error('offline')
          return base0.get(id, o)
        },
      },
    })
    expect(await screen.findByText('Generating — 1 of 3 sections')).toBeInTheDocument()
    act(() => events.resync())
    expect(await screen.findByText('Live updates are delayed. This page keeps trying.')).toBeInTheDocument()
    expect(screen.getByText('Generating — 1 of 3 sections')).toBeInTheDocument()
  })

  it('reads again on a gateway event, and ignores a stale one', async () => {
    const events = scriptedRunEvents()
    const runs = fixtureRuns()
    const get = vi.fn(runs.get)
    open(`${base}/gen-generating`, { runs: { ...runs, get }, runEvents: events.source })
    await screen.findByText('Generating — 1 of 3 sections')
    expect(get).toHaveBeenCalledTimes(1)
    await runs.cancel('gen-generating', undefined, { signal: new AbortController().signal })
    act(() => events.emit({ type: 'GenerationCancelled', generationId: 'gen-generating', artefactId: 'art-1' }))
    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(get).toHaveBeenCalledTimes(2)
  })
})

describe('C11 tabs', () => {
  it('lists each section with state, tier, foundation and flagged markers, and the gap and failure reasons', async () => {
    open(`${base}/gen-finished?tab=sections`)
    const rows = await screen.findAllByRole('listitem')
    const method = rows.find((r) => within(r).queryByText('sec-method'))!
    await waitFor(() => expect(within(method).getByText('Method statement')).toBeInTheDocument())
    expect(within(method).getByText('Complete')).toBeInTheDocument()
    expect(within(method).getByText('Partly supported')).toBeInTheDocument()
    await waitFor(() => expect(within(method).getByText('Foundation')).toBeInTheDocument())
    const team = rows.find((r) => within(r).queryByText('sec-team'))!
    expect(within(team).getByText('Gap')).toBeInTheDocument()
    expect(within(team).getByText(/the sources stayed insufficient \(insufficient_twice\)/)).toBeInTheDocument()
    expect(within(team).queryByText('Foundation')).not.toBeInTheDocument()
    const risk = rows.find((r) => within(r).queryByText('sec-risk'))!
    expect(within(risk).getByText('The AI service was unavailable')).toBeInTheDocument()
  })

  it('shows a complete section with no tier as Not graded, never as a grade', async () => {
    open(`${base}/gen-scope-narrowed?tab=sections`)
    expect(await screen.findByText('Not graded')).toBeInTheDocument()
    expect(screen.getAllByText('Flagged for review').length).toBeGreaterThan(0)
  })

  it('previews a section from A-9 by its section version number, with a link to the workspace', async () => {
    open(`${base}/gen-finished?tab=sections`)
    fireEvent.click(await screen.findByRole('button', { name: 'Preview sec-method' }))
    expect(await screen.findByText(/phased delivery model covering discovery, build and transition \[c-01\]/)).toBeInTheDocument()
    expect(screen.getByText('sec-method · Section version 2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open in Section workspace' })).toHaveAttribute('href', '/drafting/tenders/tender-1/sections/sec-method')
    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }))
    expect(screen.queryByText('Section text')).not.toBeInTheDocument()
  })

  it('says when the section text is not available', async () => {
    const reads = fixtureArtefacts()
    open(`${base}/gen-finished?tab=sections`, { artefactReads: { ...reads, readSection: () => Promise.reject(problem(503, 'ARTEFACT_CONTENT_UNAVAILABLE')) } })
    fireEvent.click(await screen.findByRole('button', { name: 'Preview sec-method' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('has no preview button for a section without text yet, and says when there are no sections', async () => {
    const a = open(`${base}/gen-quota?tab=sections`)
    expect(await screen.findByText('sec-team')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Preview sec-team' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Preview sec-method' })).toBeInTheDocument()
    a.unmount()
    open(`${base}/gen-pending?tab=sections`)
    expect(await screen.findByText('No sections yet.')).toBeInTheDocument()
  })

  it('shows the facts the document is built on and the coherence verdict', async () => {
    const a = open(`${base}/gen-finished?tab=facts`)
    expect(await screen.findByText('access_method')).toBeInTheDocument()
    expect(screen.getByText('crane')).toBeInTheDocument()
    expect(screen.getByText('Sections are consistent')).toBeInTheDocument()
    a.unmount()
    const b = open(`${base}/gen-scope-narrowed?tab=facts`)
    expect(await screen.findByText('Sections disagree on a fact — see flagged sections')).toBeInTheDocument()
    b.unmount()
    open(`${base}/gen-pending?tab=facts`)
    expect(await screen.findByText('No facts have been fixed yet.')).toBeInTheDocument()
    expect(screen.getByText('Not checked yet')).toBeInTheDocument()
  })

  it('shows the versions, the scope notice and the generation id with Copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    open(`${base}/gen-scope-narrowed?tab=details`)
    expect(await screen.findByText('Some sections were generated after your access to sources changed.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('dp-1')).toBeInTheDocument())
    expect(screen.getByText('lp-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument())
    expect(writeText).toHaveBeenCalledWith('gen-scope-narrowed')
  })

  it('shows "Not available" for the versions when A-3 cannot be read, and survives a refused clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('no')) } })
    const reads = fixtureArtefacts()
    open(`${base}/gen-finished?tab=details`, { artefactReads: { ...reads, getVersion: () => Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND')) } })
    expect((await screen.findAllByText('Not available')).length).toBe(2)
    expect(screen.queryByText(/access to sources changed/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('switches tabs and keeps the choice in the URL', async () => {
    open(`${base}/gen-finished`)
    expect(await screen.findByRole('tab', { name: 'Sections', selected: true })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Facts' }))
    expect(screen.getByTestId('where')).toHaveTextContent('?tab=facts')
    expect(screen.getByRole('tab', { name: 'Facts', selected: true })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Outline' }))
    expect(screen.getByText('The outline was approved.')).toBeInTheDocument()
  })

  it('opens on the Outline tab at the gate, and on Sections otherwise or for an unknown tab', async () => {
    const a = open(`${base}/gen-tech-1`)
    expect(await screen.findByRole('tab', { name: 'Outline', selected: true })).toBeInTheDocument()
    a.unmount()
    open(`${base}/gen-tech-1?tab=bogus`)
    expect(await screen.findByRole('tab', { name: 'Outline', selected: true })).toBeInTheDocument()
  })

  it.each([
    ['gen-pending', 'There is no outline yet.'],
    ['gen-outline-building', 'The outline is being prepared.'],
    ['gen-outline-revising', 'Your changes are being applied to the outline.'],
  ])('describes the outline of %s', async (id, text) => {
    open(`${base}/${id}?tab=outline`)
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0)
  })
})

describe('C11a outline review', () => {
  const order = () => screen.getAllByRole('listitem').map((li) => li.textContent?.replace(/[↑↓✕]/g, '').trim())

  it('shows the ordered sections with Domain Profile labels, the version, when it was ready and the countdown', async () => {
    open(`${base}/gen-tech-1`)
    expect(await screen.findByText('Organisation profile')).toBeInTheDocument()
    expect(order()).toEqual(['Executive summary', 'Organisation profile', 'Technical approach', 'Delivery plan', 'Risk matrix'])
    expect(screen.getByText(/Outline version 1 · Ready .*2026.* · Expires .*2030/)).toBeInTheDocument()
    expect(screen.getByText(/\d+ d \d+ h \d+ min left/)).toBeInTheDocument()
  })

  it('reorders, removes and adds a type from the skeleton, then submits W-4 with the version shown and the refs kept', async () => {
    const runs = fixtureRuns()
    const revise = vi.fn(runs.reviseOutline)
    open(`${base}/gen-tech-1`, { runs: { ...runs, reviseOutline: revise } })
    await screen.findByText('Organisation profile')
    expect(screen.getByRole('button', { name: 'Approve outline' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Submit changes' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Executive summary up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Risk matrix down' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Move Executive summary down' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Risk matrix' }))
    fireEvent.change(screen.getByLabelText('Add a section type'), { target: { value: 'pricing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(order()).toEqual(['Organisation profile', 'Executive summary', 'Technical approach', 'Delivery plan', 'Pricing'])
    // A person must submit before approving: the version shown is the one W-3 would approve.
    expect(screen.getByRole('button', { name: 'Approve outline' })).toBeDisabled()
    expect(screen.getByText('Submit your changes before approving.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Submit changes' }))
    await waitFor(() => expect(revise).toHaveBeenCalledTimes(1))
    expect(revise.mock.calls[0]![1]).toBe(1)
    expect(revise.mock.calls[0]![2]).toEqual([
      { ref: 'organization_profile', type: 'organization_profile' },
      { ref: 'executive_summary', type: 'executive_summary' },
      { ref: 'technical_approach', type: 'technical_approach' },
      { ref: 'delivery_plan', type: 'delivery_plan' },
      { ref: 'pricing', type: 'pricing' },
    ])
    expect(await screen.findByText(/Outline version 2/)).toBeInTheDocument()
    expect(order()).toEqual(['Organisation profile', 'Executive summary', 'Technical approach', 'Delivery plan', 'Pricing'])
  })

  it('moves an entry up', async () => {
    open(`${base}/gen-tech-1`)
    fireEvent.click(await screen.findByRole('button', { name: 'Move Organisation profile up' }))
    expect(order().slice(0, 2)).toEqual(['Organisation profile', 'Executive summary'])
  })

  it('reads types as words when Tender\'s labels cannot be read, and offers nothing to add', async () => {
    open(`${base}/gen-tech-1`, { outlineCatalogue: { read: () => Promise.reject(new Error('no tender')) } })
    expect(await screen.findByText('Organization profile')).toBeInTheDocument()
    expect(screen.getByText('Every section type of this deliverable is already in the outline.')).toBeInTheDocument()
  })

  it('discards edits', async () => {
    open(`${base}/gen-tech-1`)
    await screen.findByText('Organisation profile')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Risk matrix' }))
    expect(order()).toHaveLength(4)
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(order()).toHaveLength(5)
  })

  it('approves the shown version (W-3) and says "Building sections…" until the next change', async () => {
    const runs = fixtureRuns()
    const approve = vi.fn(async () => ({ generationId: 'gen-tech-1', artefactId: 'art-1', status: 'awaiting_outline_approval', outlineState: 'ready', outlineVersion: 1 }))
    open(`${base}/gen-tech-1`, { runs: { ...runs, approveOutline: approve } })
    fireEvent.click(await screen.findByRole('button', { name: 'Approve outline' }))
    expect(await screen.findByText('Building sections…')).toBeInTheDocument()
    expect((approve.mock.calls as unknown[][])[0]![1]).toBe(1)
    expect(screen.getByRole('button', { name: 'Approve outline' })).toBeDisabled()
  })

  it('on a stale version says the outline changed and reads the latest', async () => {
    const runs = fixtureRuns()
    let moved = false
    const get = vi.fn(async (id: string, o: { signal: AbortSignal }) => {
      const r = await runs.get(id, o)
      return moved ? { ...r, outline: { ...r.outline, version: 2, sections: r.outline.sections.slice(0, 2) } } : r
    })
    open(`${base}/gen-tech-1`, {
      runs: {
        ...runs,
        get,
        approveOutline: async () => {
          moved = true
          throw problem(409, 'WORKFLOW_STATE_CONFLICT')
        },
      },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Approve outline' }))
    expect(await screen.findByText('The outline changed — review the latest version')).toBeInTheDocument()
    expect(await screen.findByText(/Outline version 2/)).toBeInTheDocument()
    expect(order()).toEqual(['Executive summary', 'Organisation profile'])
  })

  it('on a stale version of an edit says the same', async () => {
    open(`${base}/gen-tech-1`, { runs: scripted({ reviseOutline: async () => Promise.reject(problem(409, 'WORKFLOW_STATE_CONFLICT')) }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Risk matrix' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit changes' }))
    expect(await screen.findByText('The outline changed — review the latest version')).toBeInTheDocument()
  })

  it('disables every control without use:ai-drafting', async () => {
    startPlatform({ permissions: ['read:tender'] })
    open(`${base}/gen-tech-1`)
    expect(await screen.findByRole('button', { name: 'Approve outline' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Executive summary down' })).toBeDisabled()
    expect(screen.getByLabelText('Add a section type')).toBeDisabled()
  })

  it('says when every type is already in the outline, and when the gate has closed', async () => {
    const outline = {
      state: 'ready' as const,
      version: 1,
      gateExpiresAt: '2000-01-01T00:00:00Z',
      sections: ['executive_summary', 'organization_profile', 'technical_approach', 'delivery_plan', 'risk_matrix', 'pricing', 'assumptions', 'exclusions', 'method_statement', 'team'].map((t) => ({ ref: t, type: t })),
    }
    const seed = FIXTURE_RUNS.map((r) => (r.generationId === 'gen-tech-1' ? { ...r, outline } : r))
    open(`${base}/gen-tech-1`, { runs: fixtureRuns(seed) })
    expect(await screen.findByText('Every section type of this deliverable is already in the outline.')).toBeInTheDocument()
    expect(screen.getByText('The approval window has closed')).toBeInTheDocument()
  })

  it('has an empty outline it cannot submit, and no more than 200 entries', async () => {
    const seed = FIXTURE_RUNS.map((r) => (r.generationId === 'gen-tech-1' ? { ...r, outline: { ...r.outline, sections: [{ ref: 'a', type: 'pricing' }] } } : r))
    open(`${base}/gen-tech-1`, { runs: fixtureRuns(seed) })
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Pricing' }))
    expect(screen.getByText('The outline has no sections.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit changes' })).toBeDisabled()
  })

  it('stops adding at 200 entries', async () => {
    const sections = Array.from({ length: 199 }, (_, i) => ({ ref: `s${i}`, type: 'pricing' }))
    const seed = FIXTURE_RUNS.map((r) => (r.generationId === 'gen-tech-1' ? { ...r, outline: { ...r.outline, sections } } : r))
    open(`${base}/gen-tech-1`, { runs: fixtureRuns(seed) })
    await screen.findByLabelText('Add a section type')
    fireEvent.change(screen.getByLabelText('Add a section type'), { target: { value: 'team' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText('An outline holds at most 200 sections.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
  })
})

describe('the live adapter path', () => {
  it('works through the SDK client with the flag on (W-2 then a cancel)', async () => {
    const { mockApi } = await import('@bcbp-solutions-fzc-llc/frontend-sdk/testing')
    const platform = startPlatform({ flags: { 'drafting.ai.live': true } })
    const seen: string[] = []
    mockApi({
      'GET /v1/generations/:id': () => Response.json({ generation_id: 'g-9', artefact_id: 'a-9', status: 'generating', current_stage: 'stage1', progress: { total: 2, complete: 1, gap: 0, failed: 0 }, outline: { state: 'approved', version: 1, sections: [], ready_at: null, gate_expires_at: null }, sections: [], established_facts: {}, coherence: { verdict: 'not_computed', computed_at: null }, scope_narrowed: false }),
      'POST /v1/generations/:id/cancel': (r) => {
        seen.push(`${r.method} ${new URL(r.url).pathname}`)
        return Response.json({ generation_id: 'g-9', artefact_id: 'a-9', status: 'cancelled', outline_state: 'approved', outline_version: 1 }, { status: 202 })
      },
      'GET /v1/artefacts/:id': () => problemResponse(404, 'ARTEFACT_NOT_FOUND'),
      'GET /v1/artefacts/:id/sections': () => problemResponse(404, 'ARTEFACT_NOT_FOUND'),
    })
    render(
      <platform.Wrapper>
        <DependenciesProvider value={createDependencies()}>
          <MemoryRouter initialEntries={[`${base}/g-9`]}>
            <Routes>
              <Route path="/drafting/*" element={<App />} />
            </Routes>
          </MemoryRouter>
        </DependenciesProvider>
      </platform.Wrapper>,
    )
    expect(await screen.findByText('Generating — 1 of 2 sections')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel run' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel run' }))
    await waitFor(() => expect(seen).toEqual(['POST /api/v1/generations/g-9/cancel']))
  })
})
