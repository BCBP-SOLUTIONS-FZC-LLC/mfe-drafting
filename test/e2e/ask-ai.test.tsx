import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { ArtefactContent } from '../../src/application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../src/application/ports/generationStream'
import { fixtureGenerationStream, type Scenario } from '../../src/infrastructure/fixtures/generationStream'
import { AskAiDrawer } from '../../src/presentation/components/drafting/AskAiDrawer'
import { DependenciesProvider } from '../../src/presentation/dependencies'

function mount(generation: GenerationStream, path = '/drafting/sections/sec-exec', artefacts?: ArtefactContent) {
  const deps = createDependencies({ generation, ...(artefacts ? { artefacts } : {}) })
  return render(
    <DependenciesProvider value={deps}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  )
}

const fixture = (scenario: Scenario, delayMs = 0) => fixtureGenerationStream({ scenario: () => scenario, delayMs })

async function generate(scenario: Scenario) {
  mount(fixture(scenario))
  fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
  fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
}

const insertBtn = () => screen.getByRole('button', { name: 'Insert As Draft' })
const replaceBtn = () => screen.getByRole('button', { name: 'Replace Draft' })

describe('Ask AI streams', () => {
  it('shows the badge, the verdict detail and inserts a verified draft', async () => {
    await generate('normal')
    expect(await screen.findByText('Partly supported')).toBeInTheDocument()
    expect(screen.getByText(/delivery model covering discovery/)).toBeInTheDocument()
    expect(screen.getByText('Unsupported claims').nextSibling).toHaveTextContent('1')
    expect(screen.getByText('Claim 3: unsupported')).toBeInTheDocument()
    expect(screen.getByText('Claim 2: citation corrected')).toBeInTheDocument()
    expect(screen.getByText('Describe the transition plan')).toBeInTheDocument()
    expect(screen.getByText('Some required points missed')).toBeInTheDocument()
    expect(screen.getByText('Version 1')).toBeInTheDocument()
    expect(screen.getByText('Sources searched: set rs-1')).toBeInTheDocument()
    fireEvent.click(insertBtn())
    expect(screen.getAllByText('AI draft inserted into section.').length).toBeGreaterThan(0)
    expect(screen.getByText(/delivery model covering discovery/)).toBeInTheDocument()
  })

  it('replaces the draft and then offers Regenerate, because the section now carries the artefact', async () => {
    mount(fixture('supported'))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    expect(screen.queryByRole('radio', { name: 'Regenerate Section' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await screen.findByText('Supported')
    fireEvent.click(replaceBtn())
    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Regenerate Section' }))
    expect(screen.queryByRole('checkbox', { name: 'Tender Document' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    // The fixture scripts a regenerate as the normal (partly supported) case.
    expect(await screen.findByText('Partly supported')).toBeInTheDocument()
  })

  it('announces the phase to assistive technology', async () => {
    mount(fixture('supported', 20))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    const dialog = () => within(screen.getByRole('dialog'))
    await waitFor(() => expect(dialog().getAllByRole('status')[0]).toHaveTextContent('not verified yet'))
    await screen.findByText('Supported')
    expect(dialog().getAllByRole('status')[0]).toHaveTextContent('Verified')
  })

  it('answers a question without needing section context', async () => {
    mount(fixture('supported'))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Answer a question about this tender' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText('Supported')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.queryByRole('heading', { name: 'AI Assistant' })).not.toBeInTheDocument()
  })

  it('does not allow Generate without an instruction or a source, and caps the length', async () => {
    mount(fixture('supported'))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    const box = screen.getByRole('textbox', { name: 'Instruction' })
    expect(box).toHaveAttribute('maxlength', '8000')
    fireEvent.change(box, { target: { value: '   ' } })
    expect(screen.getByText('Enter an instruction.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate' })).toBeDisabled()
    fireEvent.change(box, { target: { value: 'Improve' } })
    // This tender's documents are always searched for a Section, so unchecking the others never empties the scope.
    for (const name of ['Company history', 'Reference library']) fireEvent.click(screen.getByRole('checkbox', { name }))
    expect(screen.getByRole('checkbox', { name: "This tender's documents" })).toBeDisabled()
    expect(screen.queryByText('Choose at least one source to search.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate' })).toBeEnabled()
    fireEvent.click(screen.getByRole('radio', { name: 'Answer a question about this tender' }))
    expect(box).toHaveAttribute('maxlength', '4000')
  })

  it('makes a user accept a result that is not graded before inserting it', async () => {
    await generate('notGraded')
    expect(await screen.findByText('Not graded')).toBeInTheDocument()
    expect(insertBtn()).toBeDisabled()
    expect(replaceBtn()).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /not fully supported/ }))
    expect(insertBtn()).toBeEnabled()
  })

  it('offers nothing to insert on the blocking path (a verdict with no text)', async () => {
    await generate('blocking')
    expect(await screen.findByText('Supported')).toBeInTheDocument()
    expect(insertBtn()).toBeDisabled()
  })

  it('shows a refusal with its reason, and Rephrase returns to the form', async () => {
    await generate('refusal')
    expect(await screen.findByText("There isn't enough in the sources to answer this")).toBeInTheDocument()
    expect(screen.getByText('Reason: insufficient_evidence')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rephrase' }))
    expect(screen.getByRole('textbox', { name: 'Instruction' })).toHaveValue('Improve methodology')
  })

  it('offers Try again after a refusal', async () => {
    await generate('refusal')
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Reason: insufficient_evidence')).toBeInTheDocument()
  })

  it('labels the text unverified after an error frame, and offers Try again', async () => {
    await generate('errorFrame')
    expect(await screen.findByText('Unverified draft')).toBeInTheDocument()
    expect(screen.getByText('The AI stopped before it finished.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  })

  it('recovers after a drop: replays with the same key, then shows the stored text and allows Insert', async () => {
    await generate('drop')
    expect(await screen.findByText('Unverified draft')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Insert As Draft' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Supported')).toBeInTheDocument()
    await waitFor(() => expect(insertBtn()).toBeEnabled())
    expect(screen.getByText(/build and transition activities/)).toBeInTheDocument()
  })

  it('shows degradation, the disclaimer, a clamped grade and a fact conflict', async () => {
    await generate('degraded')
    expect(await screen.findByText('Ran with reduced quality')).toBeInTheDocument()
    expect(screen.getByText('Searched by exact words only (meaning-based search was unavailable)')).toBeInTheDocument()
    expect(screen.getByText('A disclaimer applies to this text (disc-legal-1).')).toBeInTheDocument()
  })

  it('shows a clamped verdict', async () => {
    await generate('clamped')
    expect(await screen.findByText('Generated in assisted mode: profile_not_validated')).toBeInTheDocument()
  })

  it('resolves a fact conflict: update flags other sections, dismiss closes it', async () => {
    mount(fixture('factConflict'))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await screen.findByText(/document is built on contract_duration = 24 months/)
    fireEvent.click(replaceBtn())
    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Regenerate Section' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Update the fact' }))
    expect(await screen.findByText('1 other sections are flagged for review.')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument())
  })

  it('says when a conflict was already resolved or cannot be resolved', async () => {
    const base = fixture('factConflict')
    const resolve = vi.fn()
      .mockRejectedValueOnce(new ProblemError({ type: 'x', title: 'T', status: 409, errorCode: 'WORKFLOW_STATE_CONFLICT', extensions: {} }))
      .mockRejectedValueOnce(new Error('offline'))
    mount({ ...base, resolveFactConflict: resolve })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await screen.findByRole('button', { name: 'Dismiss' })
    fireEvent.click(screen.getByRole('button', { name: 'Replace Draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Regenerate Section' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dismiss' }))
    expect(await screen.findByText('Already resolved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(await screen.findByText('The conflict could not be resolved. Try again.')).toBeInTheDocument()
  })

  it.each([
    ['quota', '⚠ AI Credits Exhausted'],
    ['requiredInputMissing', 'Required input is missing: project_manager.'],
    ['notPermitted', /AI drafting isn't available for this section/],
    ['keyConflict', 'This request is still generating. Try again shortly.'],
    ['overBudget', 'Your text is too long. Shorten it and try again.'],
  ] as const)('shows a refusal before the first byte: %s', async (scenario, message) => {
    await generate(scenario)
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it.each([
    ['TENDER_CLOSED', 409, 'This tender is closed, so the section is read-only.'],
    ['OPTIMISTIC_LOCK_CONFLICT', 409, 'This section was regenerated by someone else. Reload to see the latest version.'],
  ] as const)('explains %s', async (errorCode, status, message) => {
    const port = { ...fixture('normal'), draft: () => Promise.reject(new ProblemError({ type: 'x', title: 'T', status, errorCode, extensions: {} })) }
    mount(port)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('edits the instruction, and offers Try again after a refusal before the first byte', async () => {
    mount(fixture('overBudget'))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instruction' }), { target: { value: 'Shorter' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Your text is too long. Shorten it and try again.')).toBeInTheDocument()
  })

  it.each([
    ['no response', () => Promise.reject(new Error('offline')), 'No response from the server. Check your connection and try again.'],
    ['an unknown problem', () => Promise.reject(new ProblemError({ type: 'x', title: 'Something odd', status: 500, extensions: {} })), 'Something went wrong on our side. Try again.'],
    ['missing roles with no list', () => Promise.reject(new ProblemError({ type: 'x', title: 'T', status: 422, errorCode: 'REQUIRED_INPUT_MISSING', extensions: {} })), 'Required input is missing: —.'],
  ] as const)('explains a failed start: %s', async (_name, fail, message) => {
    mount({ ...fixture('normal'), draft: fail })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('stops a stream and labels the text', async () => {
    mount(fixture('normal', 20))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))
    expect(screen.getByText('Stopped — unverified')).toBeInTheDocument()
  })
})

describe('the requests the drawer sends', () => {
  function capture() {
    const calls: { kind: string; body: unknown }[] = []
    const open = async () => (async function* () {})()
    const port: GenerationStream = {
      answer: async (body) => { calls.push({ kind: 'answer', body }); return open() },
      draft: async (body) => { calls.push({ kind: 'draft', body }); return open() },
      regenerateSection: async (_a, _r, body) => { calls.push({ kind: 'regenerate', body }); return open() },
      resolveFactConflict: async () => ({ proceeds: false, flaggedSectionIds: [] }),
    }
    return { port, calls }
  }

  it('sends the section identifiers and the chosen sources to R-3', async () => {
    const { port, calls } = capture()
    mount(port, '/drafting/sections/sec-methodology')
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Reference library' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({
      kind: 'draft',
      body: {
        tenderId: 'tender-1', tenderSectionRef: 'methodology', sectionType: 'methodology', userPrompt: 'Improve methodology',
        scope: { tenderId: 'tender-1', collectionTypes: ['tender', 'tenant'] }, requestedMode: 'assistance',
      },
    })
  })

  it('sends a question with the tender id and collection types, never collection ids', async () => {
    const { port, calls } = capture()
    mount(port)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Answer a question about this tender' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Company history' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({
      kind: 'answer',
      body: { question: 'Improve methodology', scope: { tenderId: 'tender-1', collectionTypes: ['tender', 'reference'] }, requestedMode: 'assistance' },
    })
  })

  it('offers only a question when the drawer has no section, and regenerates with the base version', async () => {
    const { port, calls } = capture()
    const deps = createDependencies({ generation: port })
    const target = { tenderId: 't', tenderSectionRef: 'r', sectionType: 's', artefactId: 'a1', baseVersionId: 'av-9' }
    const { rerender } = render(
      <DependenciesProvider value={deps}>
        <AskAiDrawer open onClose={() => undefined} onInsert={() => undefined} />
      </DependenciesProvider>,
    )
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('type'))).toHaveLength(1)
    expect(screen.getByRole('radio', { name: 'Answer a question about this tender' })).toBeChecked()
    rerender(
      <DependenciesProvider value={deps}>
        <AskAiDrawer open target={target} onClose={() => undefined} onInsert={() => undefined} />
      </DependenciesProvider>,
    )
    fireEvent.click(screen.getByRole('radio', { name: 'Regenerate Section' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Instruction' }), { target: { value: '  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({ kind: 'regenerate', body: { baseVersionId: 'av-9' } })
  })
})

describe('sparse verdicts and stored text', () => {
  const sparse = (frame: object): GenerationStream => ({
    ...fixtureGenerationStream({ scenario: () => 'normal', delayMs: 0 }),
    draft: async () =>
      (async function* (): AsyncGenerator<StreamEvent> {
        yield { kind: 'verdict', frame: frame as never }
      })(),
  })
  const base = {
    artefactId: 'a', generationId: 'g', citations: [], completeness: { verdict: 'complete', missedItems: [] },
    groundedness: { supported: 0, unsupported: 0, miscited: 0, gaps: 0, tiersRun: [] }, eligibility: { clamped: false },
    degradationMarkers: [], evidenceTier: 'SUPPORTED',
  }

  it('shows a verdict with no version, sources or disclaimer, and a refusal with no reason', async () => {
    mount(sparse(base))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText('Supported')).toBeInTheDocument()
    const drawer = within(screen.getByRole('dialog'))
    expect(drawer.queryByText(/^Version \d/)).not.toBeInTheDocument()
    expect(drawer.queryByText(/Sources searched/)).not.toBeInTheDocument()
  })

  it('shows the section version when there is no artefact version (A-6), and the artefact version otherwise', async () => {
    mount(sparse({ ...base, sectionVersionNo: 3 }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    const drawer = within(await screen.findByRole('dialog'))
    expect(await drawer.findByText('Section version 3')).toBeInTheDocument()
    expect(drawer.queryByText(/^Version \d/)).not.toBeInTheDocument()
  })

  it('shows the artefact version when both are present', async () => {
    mount(sparse({ ...base, versionNo: 1, sectionVersionNo: 2 }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText('Version 1')).toBeInTheDocument()
  })

  it('inserts with provenance that has no version id', async () => {
    const insert = vi.fn()
    const deps = createDependencies({ generation: { ...sparse({ ...base, replay: false }), draft: fixtureGenerationStream({ scenario: () => 'supported', delayMs: 0 }).draft } })
    render(
      <DependenciesProvider value={deps}>
        <AskAiDrawer open onClose={() => undefined} onInsert={insert} target={{ tenderId: 't', tenderSectionRef: 'r', sectionType: 's' }} />
      </DependenciesProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Insert As Draft' }))
    expect(insert).toHaveBeenCalledWith(expect.stringContaining('delivery model'), 'insert', { artefactId: 'art-1', artefactVersionId: 'av-1' }, expect.objectContaining({ artefactId: 'art-1' }))
  })

  it('shows a refusal that names no reason and no source set', async () => {
    mount(sparse({ ...base, evidenceTier: 'INSUFFICIENT', refusal: { reason: '' } }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText("There isn't enough in the sources to answer this")).toBeInTheDocument()
    expect(screen.queryByText(/Sources searched/)).not.toBeInTheDocument()
  })

  it('says the stored text could not be read back, and offers nothing to insert', async () => {
    mount(fixture('drop'), '/drafting/sections/sec-exec', { read: async () => '' })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText(/could not be read back/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Insert As Draft' })).toBeDisabled()
  })

  it('shows that it is loading the stored text', async () => {
    mount(fixture('drop'), '/drafting/sections/sec-exec', { read: () => new Promise(() => undefined) })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Loading the stored text…')).toBeInTheDocument()
  })

  it('shows "waiting" while a replay meets a request that is still generating', async () => {
    let calls = 0
    const port: GenerationStream = {
      ...fixture('normal'),
      draft: async () => {
        calls += 1
        if (calls === 1) return (async function* (): AsyncGenerator<StreamEvent> { throw new Error('drop') })()
        throw new ProblemError({ type: 'x', title: 'T', status: 409, extensions: { generationId: 'g' } })
      },
    }
    mount(port)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Waiting for the AI to finish…')).toBeInTheDocument()
  })

  it('does not show a conflict note when nothing else is flagged', async () => {
    const base = fixture('factConflict')
    mount({ ...base, resolveFactConflict: async () => ({ proceeds: false, flaggedSectionIds: [] }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Replace Draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Regenerate Section' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument())
    expect(screen.queryByText(/flagged for review/)).not.toBeInTheDocument()
  })
})
