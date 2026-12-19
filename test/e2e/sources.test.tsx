import { registerNavigator } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { NetworkError, ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { GenerationStream, StreamEvent } from '../../src/application/ports/generationStream'
import type { RetrievalSets } from '../../src/application/ports/retrievalSets'
import type { VerdictFrame } from '../../src/domain/entities/generation'
import { fixtureGenerationStream, type Scenario } from '../../src/infrastructure/fixtures/generationStream'
import { FIXTURE_SETS } from '../../src/infrastructure/fixtures/retrievalSets'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { startPlatform } from '../fixtures/platform'

function mount(path: string, generation: GenerationStream, retrievalSets?: RetrievalSets) {
  const deps = createDependencies({ generation, ...(retrievalSets ? { retrievalSets } : {}) })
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

const fixture = (scenario: Scenario): GenerationStream => fixtureGenerationStream({ scenario: () => scenario, delayMs: 0 })

/** The fixture stream with its verdict changed. */
function withVerdict(scenario: Scenario, over: Partial<VerdictFrame>): GenerationStream {
  const base = fixture(scenario)
  return {
    ...base,
    draft: async (b, o) =>
      (async function* (): AsyncGenerator<StreamEvent> {
        for await (const e of await base.draft(b, o)) yield e.kind === 'verdict' ? { kind: 'verdict', frame: { ...e.frame, ...over } } : e
      })(),
  }
}

async function generate(generation: GenerationStream) {
  mount('/drafting/sections/sec-exec', generation)
  fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
  fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
  await screen.findByRole('button', { name: /Insert As Draft/ })
}

describe('clickable citation markers', () => {
  it('stay plain text without R&G\'s map, after the verdict too', async () => {
    await generate(fixture('noCitationMap'))
    expect(screen.queryByRole('button', { name: 'Open source c-01' })).not.toBeInTheDocument()
    expect(screen.getByText(/transition activities \[c-01\]/)).toBeInTheDocument()
  })

  it('open the chunk the map names, as a source card', async () => {
    await generate(fixture('supported'))
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    const panel = await screen.findByRole('region', { name: 'Source c-01' })
    expect(within(panel).getByText(/Master Services Agreement/)).toBeInTheDocument()
    expect(within(panel).getByText(/Fixture excerpt 1/)).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: 'See all sources' })).toHaveAttribute('href', '/drafting/sources/rs-1?chunk=ch-1')
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('region', { name: 'Source c-01' })).not.toBeInTheDocument()
  })

  it('show "not available" for a marker the map does not know, never failing silently', async () => {
    await generate(withVerdict('supported', { citationMap: { 'c-09': 'ch-1' } }))
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText('This source is not available.')).toBeInTheDocument()
  })

  it('show "not available" for a chunk that is not in the set, and "deleted since" for a purged one', async () => {
    await generate(withVerdict('supported', { citationMap: { 'c-01': 'ch-404' } }))
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText('This source is not available.')).toBeInTheDocument()
  })

  it('show "deleted since" for a purged chunk', async () => {
    await generate(withVerdict('supported', { retrievalSetId: 'rs-purged' }))
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText('Source deleted since.')).toBeInTheDocument()
  })

  it.each([
    ['RETRIEVAL_SET_NOT_FOUND', 404, 'This source list has expired.'],
    ['SCOPE_STORE_UNAVAILABLE', 503, "We can't check your access right now."],
    ['ARTEFACT_STORE_UNWRITABLE', 503, "Sources can't be loaded right now."],
  ])('say what went wrong when R-5 answers %s', async (errorCode, status, message) => {
    const retrievalSets: RetrievalSets = { get: () => Promise.reject(new ProblemError({ type: 'x', title: 'T', status, errorCode, extensions: {} })) }
    const deps = createDependencies({ generation: fixture('supported'), retrievalSets })
    render(
      <DependenciesProvider value={deps}>
        <MemoryRouter initialEntries={['/drafting/sections/sec-exec']}>
          <Routes><Route path="/drafting/*" element={<App />} /></Routes>
        </MemoryRouter>
      </DependenciesProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('say a source is not available when the verdict has no retrieval set', async () => {
    await generate(withVerdict('supported', { retrievalSetId: undefined }))
    fireEvent.click(screen.getByRole('button', { name: 'Open source c-01' }))
    expect(await screen.findByText('This source is not available.')).toBeInTheDocument()
  })
})

describe('verified claims open their sources', () => {
  it('opens the corrected chunk of a miscited claim, and offers nothing for unsupported ones', async () => {
    await generate(fixture('normal'))
    expect(screen.getAllByRole('button', { name: 'View sources' })).toHaveLength(2)
    expect(screen.getByText('Claim 3: unsupported').closest('li')).not.toContainElement(screen.queryAllByRole('button', { name: 'View sources' })[2] ?? null)
    fireEvent.click(screen.getAllByRole('button', { name: 'View sources' })[1]!)
    const panel = await screen.findByRole('region', { name: 'Sources for claim 2' })
    expect(within(panel).getByText('Citation corrected')).toBeInTheDocument()
    expect(within(panel).getByText(/Delivery Playbook/)).toBeInTheDocument()
  })

  it('works without the map, so it can ship before R&G merges', async () => {
    await generate(fixture('noCitationMap'))
    fireEvent.click(screen.getAllByRole('button', { name: 'View sources' })[0]!)
    expect(await screen.findByText(/Master Services Agreement/)).toBeInTheDocument()
    expect(screen.queryByText('Citation corrected')).not.toBeInTheDocument()
  })

  it('shows a gap claim as not found in the sources', async () => {
    await generate(withVerdict('normal', { citations: [{ claimOrdinal: 1, outcome: 'gap', citedChunkIds: [] }, { claimOrdinal: 2, outcome: 'miscited', citedChunkIds: ['ch-2'] }] }))
    expect(screen.getByText('Not found in the sources')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'View sources' }))
    const panel = await screen.findByRole('region', { name: 'Sources for claim 2' })
    expect(within(panel).queryByText('Citation corrected')).not.toBeInTheDocument()
    expect(within(panel).getByText(/Security Policy/)).toBeInTheDocument()
  })
})

describe('C9b: why these sources', () => {
  it('lists the set by rank, highlights ?chunk=, and opens a document in Tender', async () => {
    startPlatform({ workspace: { realm: 'tenant-acme', trial: false, slug: 'acme' } })
    const navigator = vi.fn()
    registerNavigator(navigator)
    mount('/drafting/sources/rs-1?chunk=ch-2', fixture('normal'))
    expect(await screen.findByText('The sources were sufficient.')).toBeInTheDocument()
    const cards = screen.getAllByTestId('source-card')
    expect(cards.map((c) => c.getAttribute('data-chunk-id'))).toEqual(['ch-1', 'ch-2', 'ch-7'])
    expect(cards[1]).toHaveAttribute('aria-current', 'true')
    expect(within(cards[1]!).getByText('Translated')).toBeInTheDocument()
    expect(within(cards[1]!).getByText('Weighted lower')).toBeInTheDocument()
    fireEvent.click(within(cards[0]!).getByRole('button', { name: 'Open in documents' }))
    expect(navigator).toHaveBeenLastCalledWith('tenders', '/t/acme/tenders/tender-1/documents?doc=doc-1&version=2', undefined)
  })

  it('filters by document role and by collection weighting', async () => {
    mount('/drafting/sources/rs-1', fixture('normal'))
    await screen.findByText('The sources were sufficient.')
    fireEvent.change(screen.getByLabelText('Document role'), { target: { value: 'reference' } })
    expect(screen.getAllByTestId('source-card')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Document role'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Collection'), { target: { value: 'lower' } })
    expect(screen.getAllByTestId('source-card').map((c) => c.getAttribute('data-chunk-id'))).toEqual(['ch-2'])
  })

  it('shows a purged source in place, with the notice', async () => {
    mount('/drafting/sources/rs-purged', fixture('normal'))
    expect(await screen.findByText('Source deleted since.')).toBeInTheDocument()
    expect(screen.getByText('1 source(s) were deleted since this list was made.')).toBeInTheDocument()
    expect(screen.getAllByTestId('source-card')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Open in documents' })?.closest('[data-chunk-id="ch-1"]')).toBeNull()
  })

  it('says when access was clamped and the quality was provisional, and shows the details', async () => {
    mount('/drafting/sources/rs-clamped', fixture('normal'))
    expect(await screen.findByText('Some sources were hidden because your access is limited.')).toBeInTheDocument()
    expect(screen.getByText('Some checks used a fallback, so figures here may be provisional.')).toBeInTheDocument()
    expect(screen.getByText('The sources were not sufficient: few_matches.')).toBeInTheDocument()
    expect(screen.getByText('Details')).toBeInTheDocument()
  })

  it('says nothing was found for an empty set', async () => {
    mount('/drafting/sources/rs-empty', fixture('normal'))
    expect(await screen.findByText('Nothing was found in the sources.')).toBeInTheDocument()
    expect(screen.getByText('The search could not complete: no_matches.')).toBeInTheDocument()
  })

  it('says a set has expired', async () => {
    mount('/drafting/sources/unknown', fixture('normal'))
    expect(await screen.findByText('This source list has expired.')).toBeInTheDocument()
  })

  it('offers a retry when the read fails on the network, and reads again', async () => {
    const get = vi.fn().mockRejectedValueOnce(new NetworkError(false, 'r')).mockRejectedValueOnce(new NetworkError(false, 'r')).mockResolvedValue(FIXTURE_SETS['rs-1']!)
    mount('/drafting/sources/rs-1', fixture('normal'), { get })
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('The sources were sufficient.')).toBeInTheDocument()
    // The read's own second attempt, then the user's Retry.
    expect(get).toHaveBeenCalledTimes(3)
  })

  it('says the access check is down, never "no access"', async () => {
    const get = vi.fn().mockRejectedValue(new ProblemError({ type: 'x', title: 'T', status: 503, errorCode: 'SCOPE_STORE_UNAVAILABLE', extensions: {} }))
    mount('/drafting/sources/rs-1', fixture('normal'), { get })
    expect(await screen.findByText("We can't check your access right now.")).toBeInTheDocument()
  })
})
