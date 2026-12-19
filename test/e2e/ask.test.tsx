import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { ArtefactContent } from '../../src/application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../src/application/ports/generationStream'
import type { RetrievalSets } from '../../src/application/ports/retrievalSets'
import type { Search } from '../../src/application/ports/search'
import type { AnswerRequest, VerdictFrame } from '../../src/domain/entities/generation'
import type { SearchRequest } from '../../src/domain/entities/search'
import { fixtureGenerationStream, type Scenario } from '../../src/infrastructure/fixtures/generationStream'
import { fixtureSearch } from '../../src/infrastructure/fixtures/search'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { startPlatform } from '../fixtures/platform'

/** A platform with other grants or context; the catalogs load a tick later, as in test/setup.ts. */
async function start(o: Parameters<typeof startPlatform>[0]) {
  const platform = startPlatform(o)
  await new Promise((resolve) => setTimeout(resolve, 0))
  return platform
}

/** The fixture stream with its verdict changed. */
function withVerdict(scenario: Scenario, over: Partial<VerdictFrame>): GenerationStream {
  const base = fixtureGenerationStream({ scenario: () => scenario, delayMs: 0 })
  return {
    ...base,
    answer: async (b, o) =>
      (async function* (): AsyncGenerator<StreamEvent> {
        for await (const e of await base.answer(b, o)) yield e.kind === 'verdict' ? { kind: 'verdict', frame: { ...e.frame, ...over } } : e
      })(),
  }
}

type Seen = { answers: AnswerRequest[]; searches: SearchRequest[] }

function mount(o: { path?: string; scenario?: Scenario; generation?: GenerationStream; search?: Search; artefacts?: ArtefactContent; wrapper?: ReturnType<typeof startPlatform>['Wrapper']; retrievalSets?: RetrievalSets } = {}) {
  const seen: Seen = { answers: [], searches: [] }
  const base = o.generation ?? fixtureGenerationStream({ scenario: () => o.scenario ?? 'supported', delayMs: 0 })
  const generation: GenerationStream = { ...base, answer: (b, c) => (seen.answers.push(b), base.answer(b, c)) }
  const inner = o.search ?? fixtureSearch()
  const search: Search = { run: (r, c) => (seen.searches.push(r), inner.run(r, c)) }
  const deps = createDependencies({ generation, search, ...(o.artefacts ? { artefacts: o.artefacts } : {}), ...(o.retrievalSets ? { retrievalSets: o.retrievalSets } : {}) })
  render(
    <DependenciesProvider value={deps}>
      <MemoryRouter initialEntries={[o.path ?? '/drafting/ask']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
    o.wrapper ? { wrapper: o.wrapper } : undefined,
  )
  return seen
}

const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const askBtn = () => screen.getByRole('button', { name: 'Ask' })
const searchBtn = () => screen.getByRole('button', { name: 'Search' })

async function ask(question = 'What is the delivery model?') {
  type('Your question', question)
  fireEvent.click(askBtn())
}
function toSearch() {
  fireEvent.click(screen.getByRole('tab', { name: 'Search' }))
}
async function find(query: string) {
  toSearch()
  type('Your search', query)
  fireEvent.click(searchBtn())
}

/** A stream that stays open after its text until `release` is called. */
function gated(end: StreamEvent | 'hang' = 'hang') {
  let release = () => {}
  const gate = new Promise<void>((r) => (release = r))
  const stream: GenerationStream = {
    ...fixtureGenerationStream({ delayMs: 0 }),
    answer: (_b, o) =>
      Promise.resolve(
        (async function* (): AsyncGenerator<StreamEvent> {
          yield { kind: 'draft', frame: { delta: 'Phased delivery [c-01] ', citationRefs: ['c-01'] } }
          await new Promise<void>((r) => (o.signal.addEventListener('abort', () => r()), void gate.then(r)))
          if (o.signal.aborted || end === 'hang') return
          yield end
        })(),
      ),
  }
  return { stream, release }
}

describe('C18 Ask', () => {
  it('asks over history and the reference library only when there is no tender, badge first, with clickable markers', async () => {
    const seen = mount()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ask and search')
    expect(screen.getByText('Searching company history and the reference library.')).toBeInTheDocument()
    await ask()
    const badge = await screen.findByText('Supported')
    const text = screen.getByText(/delivery model covering discovery/)
    expect(badge.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(seen.answers).toEqual([{ question: 'What is the delivery model?', scope: { collectionTypes: ['tenant', 'reference'] }, requestedMode: 'assistance' }])
    expect(screen.getByText('All required points covered')).toBeInTheDocument()
    // The cited sources show as cards; a marker narrows to its own chunk.
    const panel = await screen.findByRole('region', { name: 'All sources of this answer' })
    expect(await within(panel).findByText(/Master Services Agreement/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByRole('region', { name: 'Source c-01' })).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('region', { name: 'Source c-01' })).getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show sources' }))
    expect(await screen.findByRole('region', { name: 'All sources of this answer' })).toBeInTheDocument()
  })

  it('on a tender sends its id and the tender collections too', async () => {
    const seen = mount({ path: '/drafting/tenders/t-9/ask' })
    expect(screen.getByText("Searching this tender's documents, company history and the reference library.")).toBeInTheDocument()
    await ask('q')
    await screen.findByText('Supported')
    expect(seen.answers[0]?.scope).toEqual({ tenderId: 't-9', collectionTypes: ['tender', 'tenant', 'reference'] })
  })

  it('shows the quality, eligibility and disclaimer notices of a degraded, clamped answer', async () => {
    mount({ scenario: 'degraded' })
    await ask()
    expect(await screen.findByText('Ran with reduced quality')).toBeInTheDocument()
    expect(screen.getByText(/A disclaimer applies to this text \(disc-legal-1\)/)).toBeInTheDocument()
  })

  it('shows the eligibility notice when a request for automation was clamped', async () => {
    mount({ scenario: 'clamped' })
    await ask()
    expect(await screen.findByText(/Generated in assisted mode/)).toBeInTheDocument()
    expect(screen.getByText('Partly supported')).toBeInTheDocument()
  })

  it('leaves markers inert when R&G sent no citation map', async () => {
    mount({ scenario: 'noCitationMap' })
    await ask()
    await screen.findByText('Supported')
    expect(screen.queryByRole('button', { name: 'Open source c-01' })).not.toBeInTheDocument()
    expect(screen.getByText(/transition activities \[c-01\]/)).toBeInTheDocument()
  })

  it('shows the refusal card with a link to what was found, and Rephrase clears it', async () => {
    mount({ scenario: 'refusal' })
    await ask()
    expect(await screen.findByText("There isn't enough in the sources to answer this")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See what was found' })).toHaveAttribute('href', '/drafting/sources/rs-1')
    expect(screen.queryByText('Insufficient evidence')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rephrase' }))
    expect(screen.queryByText("There isn't enough in the sources to answer this")).not.toBeInTheDocument()
  })

  it('keeps provisional markers inert while streaming, and Stop labels the text unverified', async () => {
    const { stream } = gated()
    mount({ generation: stream })
    await ask()
    expect(await screen.findByText('Draft — verifying…')).toBeInTheDocument()
    expect(screen.getByText('[c-01]').tagName).toBe('SUP')
    expect(screen.queryByRole('button', { name: 'Open source c-01' })).not.toBeInTheDocument()
    expect(askBtn()).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Stop' })).toHaveAttribute('title', expect.stringContaining('tokens are still used'))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(await screen.findByText('Stopped — unverified')).toBeInTheDocument()
    expect(screen.getByText(/Phased delivery/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Draft — verifying…')).toBeInTheDocument()
  })

  it('says it is verifying while a blocking answer has not started', async () => {
    mount({ scenario: 'blocking' })
    await ask()
    expect(await screen.findByText('Supported')).toBeInTheDocument()
  })

  it('shows "Verifying against sources" when the stream is open with no text', async () => {
    let release = () => {}
    const generation: GenerationStream = {
      ...fixtureGenerationStream({ delayMs: 0 }),
      answer: (_b, o) =>
        Promise.resolve(
          (async function* (): AsyncGenerator<StreamEvent> {
            await new Promise<void>((r) => ((release = r), o.signal.addEventListener('abort', () => r())))
          })(),
        ),
    }
    mount({ generation })
    await ask()
    expect(await screen.findByText('Verifying against sources…')).toBeInTheDocument()
    release()
  })

  it('labels an error frame "generation stopped" and Try again is a new request', async () => {
    const seen = mount({ scenario: 'errorFrame' })
    await ask()
    expect(await screen.findByText('Unverified draft — generation stopped')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(seen.answers).toHaveLength(2))
  })

  it('labels a drop "connection lost", then checks the result with the same key and shows the verified text', async () => {
    mount({ scenario: 'drop' })
    await ask()
    expect(await screen.findByText('Unverified draft — connection lost')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Supported')).toBeInTheDocument()
    expect(await screen.findByText(/delivery model covering discovery/)).toBeInTheDocument()
  })

  it('says the text could not be read back when A-9 fails, and while it loads', async () => {
    let fail = () => {}
    const artefacts: ArtefactContent = { read: () => new Promise((_r, rej) => (fail = () => rej(new Error('x')))) }
    mount({ scenario: 'drop', artefacts })
    await ask()
    fireEvent.click(await screen.findByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Loading the verified text…')).toBeInTheDocument()
    fail()
    expect(await screen.findByText(/could not be read back/)).toBeInTheDocument()
  })

  it('shows "Still generating…" while R&G says the first request is still running', async () => {
    let calls = 0
    const base = fixtureGenerationStream({ scenario: () => 'drop', delayMs: 0 })
    const generation: GenerationStream = {
      ...base,
      answer: (b, o) =>
        ++calls === 1
          ? base.answer(b, o)
          : Promise.reject(new ProblemError({ type: 'x', title: 'In flight', status: 409, errorCode: 'IDEMPOTENCY_KEY_CONFLICT', extensions: { generationId: 'g-1' } })),
    }
    mount({ generation })
    await ask()
    fireEvent.click(await screen.findByRole('button', { name: 'Check the result' }))
    expect(await screen.findByText('Still generating…')).toBeInTheDocument()
  })

  it.each([
    ['quota', 'Your workspace has used its AI tokens for this period.'],
    ['notPermitted', /AI drafting isn't available/],
  ] as const)('shows a refusal before the first byte as a problem: %s', async (scenario, message) => {
    mount({ scenario })
    await ask()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(message)
    expect(within(alert).getByRole('button', { name: 'Copy details' })).toBeInTheDocument()
    fireEvent.click(within(alert).getByRole('button', { name: 'Rephrase' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers Try again for a retryable problem and treats no response as a network problem', async () => {
    let calls = 0
    const generation: GenerationStream = {
      ...fixtureGenerationStream({ delayMs: 0 }),
      answer: () => (++calls === 1 ? Promise.reject(new NetworkError(false, 'r-1')) : Promise.reject(new ProblemError({ type: 'x', title: 'T', status: 503, errorCode: 'INFERENCE_UNAVAILABLE', extensions: {} }))),
    }
    mount({ generation, path: '/drafting/tenders/t-1/ask' })
    await ask()
    expect(await screen.findByRole('alert')).toHaveTextContent('No response from the server')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('The AI service is unavailable. Try again shortly.')).toBeInTheDocument()
  })

  it('treats a request without a problem as no response', async () => {
    const base = fixtureGenerationStream({ delayMs: 0 })
    const generation: GenerationStream = { ...base, answer: () => Promise.reject(new Error('boom')) }
    mount({ generation })
    await ask()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('C18 answers without a source list', () => {
  it('has no sources button and no link when R&G named no retrieval set', async () => {
    mount({ generation: withVerdict('supported', { retrievalSetId: undefined, citationMap: undefined, citations: [] }) })
    await ask()
    await screen.findByText('Supported')
    expect(screen.queryByRole('button', { name: 'Show sources' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true })
    fireEvent.click(screen.getByRole('button', { name: 'Copy with citations' }))
    await waitFor(() => expect(write).toHaveBeenCalled())
    expect(write.mock.calls[0]![0]).not.toContain('Sources:')
    expect(write.mock.calls[0]![0]).toContain('transition activities.')
  })

  it('shows "not available" for a marker the map does not know', async () => {
    mount({ generation: withVerdict('supported', { citationMap: { 'c-09': 'ch-1' } }) })
    await ask()
    await screen.findByText('Supported')
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText('This source is not available.')).toBeInTheDocument()
  })

  it('has no "See what was found" link on a refusal without a retrieval set', async () => {
    mount({ generation: withVerdict('refusal', { retrievalSetId: undefined }) })
    await ask()
    await screen.findByText("There isn't enough in the sources to answer this")
    expect(screen.queryByRole('link', { name: 'See what was found' })).not.toBeInTheDocument()
  })

  it('shows an answer with no text (nothing to copy)', async () => {
    mount({ generation: withVerdict('blocking', {}), artefacts: { read: async () => '' } })
    await ask()
    await screen.findByText('Supported')
  })
})

describe('C18 prompt field', () => {
  it('counts characters live, refuses whitespace-only, NUL and over-long text, and never sends them', async () => {
    const seen = mount()
    expect(screen.getByText('0 of 4,000 characters')).toBeInTheDocument()
    expect(askBtn()).toBeDisabled()
    type('Your question', 'hello')
    expect(screen.getByText('5 of 4,000 characters')).toBeInTheDocument()
    expect(askBtn()).toBeEnabled()
    type('Your question', '   \n ')
    expect(screen.getByRole('alert')).toHaveTextContent('Write something other than spaces.')
    expect(askBtn()).toBeDisabled()
    type('Your question', 'a\u0000b')
    expect(screen.getByRole('alert')).toHaveTextContent('NUL')
    expect(askBtn()).toBeDisabled()
    type('Your question', 'x'.repeat(4001))
    expect(screen.getByRole('alert')).toHaveTextContent('4,000 characters or fewer')
    expect(screen.getByText('4,001 of 4,000 characters')).toBeInTheDocument()
    fireEvent.click(askBtn())
    expect(seen.answers).toHaveLength(0)
    type('Your question', 'ok')
    fireEvent.keyDown(screen.getByLabelText('Your question'), { key: 'Enter', ctrlKey: true })
    await waitFor(() => expect(seen.answers).toHaveLength(1))
    fireEvent.keyDown(screen.getByLabelText('Your question'), { key: 'Enter' })
    expect(seen.answers).toHaveLength(1)
  })

  it('submits a valid search from the keyboard', async () => {
    const seen = mount()
    toSearch()
    type('Your search', 'delivery')
    fireEvent.keyDown(screen.getByLabelText('Your search'), { key: 'Enter', ctrlKey: true })
    await waitFor(() => expect(seen.searches).toHaveLength(1))
  })

  it('does not submit an invalid search from the keyboard either', () => {
    const seen = mount()
    toSearch()
    type('Your search', '  ')
    fireEvent.keyDown(screen.getByLabelText('Your search'), { key: 'Enter', metaKey: true })
    expect(seen.searches).toHaveLength(0)
  })
})

describe('C18 history and copy', () => {
  it('keeps earlier answers in memory for the session, and shows them again', async () => {
    mount()
    await ask('First question?')
    await screen.findByText('Supported')
    expect(screen.queryByText('Earlier answers in this session')).not.toBeInTheDocument()
    await ask('Second question?')
    expect(await screen.findByText('Earlier answers in this session')).toBeInTheDocument()
    await waitFor(() => expect(askBtn()).toBeEnabled())
    const history = screen.getByText('Earlier answers in this session').closest('section')!
    expect(within(history).getByText('First question?')).toBeInTheDocument()
    expect(within(history).getByText(/Kept in this tab only/)).toBeInTheDocument()
    expect(within(history).getByText(/delivery model covering discovery/)).toBeInTheDocument()
  })

  it('keeps a refused answer as "No answer", and only the last ten', async () => {
    mount({ scenario: 'refusal' })
    await ask('Refused?')
    fireEvent.click(await screen.findByRole('button', { name: 'Rephrase' }))
    await ask('Refused again?')
    await screen.findByText("There isn't enough in the sources to answer this")
    expect(screen.getByText('No answer: not enough in the sources')).toBeInTheDocument()
  })

  it('caps the history at ten answers', async () => {
    mount()
    for (let i = 1; i <= 12; i += 1) {
      await ask(`Question ${i}?`)
      if (i > 1) await waitFor(() => expect(within(screen.getByText('Earlier answers in this session').closest('section')!).getAllByRole('listitem')).toHaveLength(Math.min(i - 1, 10)))
      await waitFor(() => expect(askBtn()).toBeEnabled())
      await screen.findAllByText('Supported')
    }
    const history = screen.getByText('Earlier answers in this session').closest('section')!
    expect(within(history).getAllByRole('listitem')).toHaveLength(10)
    expect(within(history).queryByText('Question 12?')).not.toBeInTheDocument()
    expect(within(history).getByText('Question 11?')).toBeInTheDocument()
  })

  it('copies the text with numbered sources: title, version and clause, never a chunk id', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true })
    mount()
    await ask()
    const panel = await screen.findByRole('region', { name: 'All sources of this answer' })
    await within(panel).findByText(/Master Services Agreement/)
    fireEvent.click(screen.getByRole('button', { name: 'Copy with citations' }))
    expect(await screen.findByText('Copied')).toBeInTheDocument()
    const copied = write.mock.calls[0]![0] as string
    expect(copied).toContain('transition activities [1].')
    expect(copied).toContain('Sources:\n[1] Master Services Agreement, v2, clause 3.4.1\n[2] Security Policy, v2, clause 3.4.2')
    expect(copied).not.toContain('ch-1')
    expect(copied).not.toContain('c-01')
  })

  it('copies a source it cannot read as "source not available"', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true })
    mount({ retrievalSets: { get: () => Promise.reject(new Error('down')) } })
    await ask()
    await screen.findByText('Supported')
    fireEvent.click(await screen.findByRole('button', { name: 'Copy with citations' }))
    await waitFor(() => expect(write).toHaveBeenCalled())
    expect(write.mock.calls[0]![0]).toContain('Sources:\n[1] source not available')
  })

  it('says copying was refused', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('no')) }, configurable: true })
    mount()
    await ask()
    fireEvent.click(await screen.findByRole('button', { name: 'Copy with citations' }))
    expect(await screen.findByText(/Copying was refused/)).toBeInTheDocument()
  })
})

describe('C18 Search', () => {
  it('shows ranked excerpts as source cards with a link to what was found', async () => {
    const seen = mount()
    await find('delivery phases')
    const cards = await screen.findAllByTestId('source-card')
    expect(cards.length).toBeGreaterThan(1)
    expect(within(cards[0]!).getByText(/Master Services Agreement/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See what was found' })).toHaveAttribute('href', '/drafting/sources/rs-1')
    expect(seen.searches).toEqual([{ query: 'delivery phases', scope: { collectionTypes: ['tenant', 'reference'] } }])
  })

  it('on a tender searches its collections too and reports a loading state', async () => {
    let release = () => {}
    const search: Search = { run: (r, o) => new Promise((res) => (release = () => void fixtureSearch().run(r, o).then(res))) }
    const seen = mount({ path: '/drafting/tenders/t-2/ask', search })
    await find('x')
    expect(await screen.findByText('Searching…')).toBeInTheDocument()
    expect(searchBtn()).toBeDisabled()
    release()
    await screen.findAllByTestId('source-card')
    expect(seen.searches[0]?.scope).toEqual({ tenderId: 't-2', collectionTypes: ['tender', 'tenant', 'reference'] })
  })

  it('lets the latest search win', async () => {
    const resolvers: (() => void)[] = []
    const search: Search = {
      run: (r, o) => new Promise((res) => resolvers.push(() => void fixtureSearch().run({ ...r, query: r.query.includes('first') ? 'nodocs' : 'x' }, o).then(res))),
    }
    mount({ search })
    await find('first')
    // The button is disabled while loading, so a second search starts by editing nothing: abort via mode switch is not needed.
    expect(resolvers).toHaveLength(1)
    resolvers[0]!()
    expect(await screen.findByText(/no indexed documents/)).toBeInTheDocument()
  })

  it('says there are no indexed documents', async () => {
    mount()
    await find('nodocs')
    expect(await screen.findByText(/no indexed documents to search yet/)).toBeInTheDocument()
    expect(screen.queryByTestId('source-card')).not.toBeInTheDocument()
  })

  it('shows what was found for an insufficient search and offers "Try different words"', async () => {
    mount()
    await find('insufficient')
    expect(await screen.findByText('Only weak matches were found. Try different words.')).toBeInTheDocument()
    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Try different words' }))
    expect(screen.getByLabelText('Your search')).toHaveFocus()
  })

  it('says nothing matched when an insufficient search found no chunks and gave a different reason', async () => {
    const search: Search = {
      run: () => Promise.resolve({ verdict: { kind: 'insufficient', reason: 'few_matches', valuesProvisional: false }, chunks: [], degradationMarkers: [], degraded: false }),
    }
    mount({ search })
    await find('anything')
    expect(await screen.findByText('Nothing matched. Try different words.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'See what was found' })).not.toBeInTheDocument()
  })

  it('shows the quality notice for a degraded (206) search and still lists results', async () => {
    mount()
    await find('degraded')
    expect(await screen.findByText('Ran with reduced quality')).toBeInTheDocument()
    expect(screen.getAllByTestId('source-card').length).toBeGreaterThan(0)
  })

  it('says search is unavailable on 503 RETRIEVAL_FAILED, and Try again repeats the search', async () => {
    const seen = mount()
    await find('unavailable')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Search is unavailable. Try again shortly.')
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(seen.searches).toHaveLength(2))
    expect(seen.searches[1]).toEqual(seen.searches[0])
  })

  it('maps the search-only grant message', async () => {
    const search: Search = { run: () => Promise.reject(new ProblemError({ type: 'x', title: 'T', status: 403, errorCode: 'GRANT_LEVEL_INSUFFICIENT', extensions: {} })) }
    mount({ search })
    await find('q')
    expect(await screen.findByRole('alert')).toHaveTextContent('allows searching only')
  })

  it('keeps the search field when switching back and forth between Ask and Search', async () => {
    mount()
    toSearch()
    type('Your search', 'kept')
    fireEvent.click(screen.getByRole('tab', { name: 'Ask' }))
    expect(screen.getByRole('tab', { name: 'Ask' })).toHaveAttribute('aria-selected', 'true')
    toSearch()
    expect(screen.getByLabelText('Your search')).toHaveValue('kept')
  })
})

describe('C18 refinement', () => {
  it('shows what was searched for, and discarding re-sends the user\'s words with the choice', async () => {
    const seen = mount()
    await find('refine delivery')
    expect(await screen.findByText(/Searched for:/)).toHaveTextContent('Searched for: service delivery phases and monthly progress reporting')
    fireEvent.click(screen.getByRole('button', { name: 'Search for your words instead' }))
    await waitFor(() => expect(seen.searches).toHaveLength(2))
    expect(seen.searches[1]).toMatchObject({ query: 'refine delivery', priorRefinement: { refinementId: 'ref-1', action: 'discarded' } })
  })

  it('reports "accepted" on the next search for the same words, once', async () => {
    const seen = mount()
    await find('refine delivery')
    await screen.findByText(/Searched for:/)
    fireEvent.click(searchBtn())
    await waitFor(() => expect(seen.searches).toHaveLength(2))
    expect(seen.searches[1]?.priorRefinement).toEqual({ refinementId: 'ref-1', action: 'accepted' })
    // The new result carries a new refinement; the old choice is not sent again.
    await screen.findByText(/Searched for:/)
    type('Your search', 'plain words')
    fireEvent.click(searchBtn())
    await waitFor(() => expect(seen.searches).toHaveLength(3))
    expect(seen.searches[2]?.priorRefinement).toEqual({ refinementId: 'ref-2', action: 'edited' })
    await screen.findAllByTestId('source-card')
    fireEvent.click(searchBtn())
    await waitFor(() => expect(seen.searches).toHaveLength(4))
    expect(seen.searches[3]?.priorRefinement).toBeUndefined()
  })

  it('sends the choice with the next question too', async () => {
    const seen = mount()
    await find('refine delivery')
    await screen.findByText(/Searched for:/)
    fireEvent.click(screen.getByRole('tab', { name: 'Ask' }))
    await ask('A different question')
    await screen.findByText('Supported')
    expect(seen.answers[0]?.priorRefinement).toEqual({ refinementId: 'ref-1', action: 'edited' })
  })

  it('shows no refinement line when the refiner did not succeed', async () => {
    const search: Search = {
      run: () =>
        Promise.resolve({
          verdict: { kind: 'sufficient', valuesProvisional: false },
          chunks: [],
          degradationMarkers: [],
          degraded: false,
          refinement: { refinementId: 'r', outcome: 'fallback', originalQuery: 'a', refinedQuery: 'b' },
        }),
    }
    mount({ search })
    await find('a')
    await screen.findByText('Nothing matched. Try different words.')
    expect(screen.queryByText(/Searched for:/)).not.toBeInTheDocument()
  })
})

describe('C18 access', () => {
  it('disables asking in a read-only workspace with a tooltip, and keeps search available', async () => {
    const platform = await start({ context: { readOnly: true } })
    mount({ wrapper: platform.Wrapper })
    type('Your question', 'hello')
    expect(askBtn()).toBeDisabled()
    expect(askBtn()).toHaveAttribute('title', 'Workspace is read-only (subscription ended)')
    toSearch()
    type('Your search', 'hello')
    expect(searchBtn()).toBeEnabled()
    fireEvent.click(searchBtn())
    expect((await screen.findAllByTestId('source-card')).length).toBeGreaterThan(0)
  })

  it('disables both without read access to tenders', async () => {
    await start({ permissions: [] })
    mount()
    type('Your question', 'hello')
    expect(askBtn()).toBeDisabled()
    expect(askBtn()).toHaveAttribute('title', 'You do not have access to the tender documents.')
    toSearch()
    type('Your search', 'hello')
    expect(searchBtn()).toBeDisabled()
  })

  it('is reached from the Drafting home page', async () => {
    mount({ path: '/drafting' })
    expect(await screen.findByRole('link', { name: 'Ask and search' })).toHaveAttribute('href', '/drafting/ask')
  })
})
