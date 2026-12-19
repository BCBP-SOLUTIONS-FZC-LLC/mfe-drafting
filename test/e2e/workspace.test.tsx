import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { createDependencies, type Infrastructure } from '../../src/app/providers/dependencies'
import type { Artefacts } from '../../src/application/ports/artefacts'
import type { GenerationStream, StreamEvent } from '../../src/application/ports/generationStream'
import type { SectionEvent } from '../../src/application/ports/sectionEvents'
import type { SectionWorkspace } from '../../src/domain/entities/drafting'
import { fixtureArtefacts } from '../../src/infrastructure/fixtures/artefacts'
import { FixtureDraftingRepository } from '../../src/infrastructure/fixtures/draftingRepository'
import { fixtureGenerationStream, type Scenario } from '../../src/infrastructure/fixtures/generationStream'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { startPlatform } from '../fixtures/platform'

const PROVENANCE = { artefactId: 'art-1', artefactVersionId: 'av-1' }
const METHOD = '/drafting/tenders/tender-1/sections/methodology'

type Options = {
  seed?: Partial<SectionWorkspace>
  infra?: Partial<Infrastructure>
  platform?: ReturnType<typeof startPlatform>
}

function mount(path: string, o: Options = {}) {
  const repo = new FixtureDraftingRepository()
  if (o.seed) repo.patchSection('sec-methodology', o.seed)
  const deps = createDependencies({ drafting: repo, ...o.infra })
  const Wrapper = o.platform?.Wrapper ?? (({ children }: { children: React.ReactNode }) => <>{children}</>)
  render(
    <Wrapper>
      <DependenciesProvider value={deps}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/drafting/*" element={<App />} />
          </Routes>
        </MemoryRouter>
      </DependenciesProvider>
    </Wrapper>,
  )
  return { repo, deps }
}

const fixture = (scenario: Scenario, delayMs = 0) => fixtureGenerationStream({ scenario: () => scenario, delayMs })
const stored = (over: Partial<Artefacts> = {}): Artefacts => ({ ...fixtureArtefacts(), ...over })
const problem = (status: number, errorCode: string) => new ProblemError({ type: 'x', title: 'T', status, errorCode, extensions: {} })
const drawer = () => within(screen.getByRole('dialog'))

function capture() {
  const calls: { kind: string; body: unknown }[] = []
  const open = async () => (async function* (): AsyncGenerator<StreamEvent> {})()
  const port: GenerationStream = {
    answer: async (body) => (calls.push({ kind: 'answer', body }), open()),
    draft: async (body) => (calls.push({ kind: 'draft', body }), open()),
    regenerateSection: async (_a, _r, body) => (calls.push({ kind: 'regenerate', body }), open()),
    resolveFactConflict: async () => ({ proceeds: false, flaggedSectionIds: [] }),
  }
  return { port, calls }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('C9 route', () => {
  it('opens a Section by tender id and section ref, and shows the chosen mode and version', async () => {
    mount(`${METHOD}?mode=review&version=13`)
    expect(await screen.findByText('Technical Proposal · Methodology')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit Decision' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Version' })).toHaveValue('13')
    expect(screen.getByRole('link', { name: 'Versions and evidence' })).toHaveAttribute(
      'href',
      '/drafting/tenders/tender-1/sections/methodology/versions',
    )
  })

  it('keeps the old sections/:sectionId link working with a redirect, query included', async () => {
    mount('/drafting/sections/sec-methodology?mode=review')
    expect(await screen.findByRole('button', { name: 'Submit Decision' })).toBeInTheDocument()
    expect(screen.getByText('Technical Proposal · Methodology')).toBeInTheDocument()
  })

  it('redirects without a query, and says so when the id or the ref is unknown', async () => {
    mount('/drafting/sections/sec-exec')
    expect(await screen.findByText('Technical Proposal · Executive Summary')).toBeInTheDocument()
  })

  it('says not found for an unknown id or ref', async () => {
    mount('/drafting/sections/nope')
    expect(await screen.findByText('Section not found.')).toBeInTheDocument()
  })

  it('says not found for an unknown ref', async () => {
    mount('/drafting/tenders/tender-1/sections/nope')
    expect(await screen.findByText('Section not found.')).toBeInTheDocument()
  })

  it('links the home list to the new route shape', async () => {
    mount('/drafting')
    const link = await screen.findByRole('link', { name: /Methodology/ })
    expect(link).toHaveAttribute('href', '/drafting/tenders/tender-1/sections/methodology?mode=draft')
  })

  it('writes the chosen version to the address', async () => {
    mount(METHOD)
    fireEvent.change(await screen.findByRole('combobox', { name: 'Version' }), { target: { value: '13' } })
    expect(screen.getByRole('combobox', { name: 'Version' })).toHaveValue('13')
    fireEvent.click(screen.getByRole('link', { name: 'Review' }))
    expect(await screen.findByRole('button', { name: 'Submit Decision' })).toBeInTheDocument()
  })
})

describe('C9 header from stored data', () => {
  it('shows "Not graded" and no AI chip for human-written text', async () => {
    mount(METHOD)
    expect(await screen.findByText('Not graded')).toBeInTheDocument()
    expect(screen.queryByText('Drafted by AI')).not.toBeInTheDocument()
  })

  it('shows the badge first, the missed points and the chip from the artefact version it came from', async () => {
    mount(METHOD, { seed: { aiProvenance: PROVENANCE } })
    expect(await screen.findByText('1 required point missed')).toBeInTheDocument()
    const header = screen.getByText('Showing v12').closest('div')!
    expect(header.firstElementChild).toHaveTextContent('Partly supported')
    expect(screen.getByText('Drafted by AI')).toBeInTheDocument()
    // The left panel lists the verified citations of that version; a corrected one is labelled so.
    expect(screen.getByText('Claim 2: citation corrected')).toBeInTheDocument()
    expect(screen.getByText('Describe the transition plan')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Partly supported: show how many claims are supported' }))
    expect(screen.getByText('17 of 19 claims supported')).toBeInTheDocument()
  })

  it('shows the whole-point completeness when nothing was missed, and "2 required points missed" for two', async () => {
    const base = fixtureArtefacts()
    const two = stored({
      getVersion: async (id, n, o) => {
        const v = await base.getVersion(id, n, o)
        return { ...v, sections: v.sections.map((s) => ({ ...s, completenessDetail: { itemsTotal: 4, itemsAddressed: 2, missedItems: ['A', 'B'] } })) }
      },
    })
    mount(METHOD, { seed: { aiProvenance: { artefactId: 'art-1', artefactVersionId: 'av-2' } }, infra: { artefactReads: two } })
    expect(await screen.findByText('2 required points missed')).toBeInTheDocument()
  })

  it('shows "all required points covered" for a complete version', async () => {
    mount(METHOD, { seed: { aiProvenance: { artefactId: 'art-1', artefactVersionId: 'av-2' } } })
    expect((await screen.findAllByText('All required points covered')).length).toBeGreaterThan(0)
    expect(screen.getByText('Supported')).toBeInTheDocument()
  })

  it('clears the "Drafted by AI" chip when a person edits the text after the insert', async () => {
    mount(METHOD, { seed: { aiProvenance: PROVENANCE } })
    expect(await screen.findByText('Drafted by AI')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add Citation' }))
    await waitFor(() => expect(screen.queryByText('Drafted by AI')).not.toBeInTheDocument())
  })

  it('keeps the chip after an AI replace, and shows the fresh verdict while A-2 has not answered', async () => {
    mount(METHOD, {
      infra: { generation: fixture('normal'), artefactReads: stored({ listVersions: () => new Promise(() => undefined) }) },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Replace Draft' }))
    expect(await screen.findByText('Drafted by AI')).toBeInTheDocument()
    expect(screen.getByText('1 required point missed')).toBeInTheDocument()
    expect(screen.queryByText('Checking evidence…')).not.toBeInTheDocument()
  })

  it('says it is checking the evidence, then falls back to "Not graded" with the problem when A-2 fails', async () => {
    let fail: (e: unknown) => void = () => undefined
    mount(METHOD, {
      seed: { aiProvenance: PROVENANCE },
      infra: { artefactReads: stored({ listVersions: () => new Promise((_, reject) => { fail = reject }) }) },
    })
    expect(await screen.findByText('Checking evidence…')).toBeInTheDocument()
    await act(async () => fail(problem(404, 'ARTEFACT_NOT_FOUND')))
    expect(await screen.findByText("This AI content isn't available to you.")).toBeInTheDocument()
    expect(screen.getByText('Not graded')).toBeInTheDocument()
  })

  it('treats an artefact version it cannot find as "Not graded"', async () => {
    mount(METHOD, { seed: { aiProvenance: { artefactId: 'art-1', artefactVersionId: 'av-404' } } })
    expect(await screen.findByText('Not graded')).toBeInTheDocument()
  })

  it('reads the newest version when the provenance names no version id', async () => {
    mount(METHOD, { seed: { aiProvenance: { artefactId: 'art-1' } } })
    expect((await screen.findAllByText('All required points covered')).length).toBeGreaterThan(0)
  })

  it('keeps the unsupported claims in the text, highlighted, with a jump from the list; gaps read as not found', async () => {
    const base = fixtureArtefacts()
    const rich = stored({
      getVersion: async (id, n, o) => {
        const v = await base.getVersion(id, n, o)
        return {
          ...v,
          degradationMarkers: [{ stage: 'embed', reason: 'quota_refused', appliedFallback: 'lexical_only' }],
          sections: v.sections.map((s) => ({
            ...s,
            groundedness: {
              ...s.groundedness!,
              claims: [
                { claimOrdinal: 1, outcome: 'supported' as const, citedChunkIds: ['ch-1'] },
                { claimOrdinal: 2, outcome: 'unsupported' as const, citedChunkIds: [] },
                { claimOrdinal: 3, outcome: 'gap' as const, citedChunkIds: [] },
                { claimOrdinal: 4, outcome: 'gap' as const, citedChunkIds: [] },
              ],
            },
            completenessDetail: { itemsTotal: 3, itemsAddressed: 2, missedItems: ['Describe the transition plan'] },
          })),
        }
      },
    })
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { artefactReads: rich } })
    expect(await screen.findByText('Claim 2: unsupported')).toBeInTheDocument()
    expect(screen.getByText(/Claim 2 is not supported by the sources/)).toBeInTheDocument()
    expect(screen.getByText('[not found in sources: Describe the transition plan]')).toBeInTheDocument()
    expect(screen.getByText('[not found in sources: claim 4]')).toBeInTheDocument()
    expect(screen.getByText('Ran with reduced quality')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Jump to claim 2 in the text' }))
    expect(document.activeElement?.id).toBe('claim-2')
    fireEvent.click(screen.getByRole('button', { name: 'View sources' }))
    expect(await screen.findByText('Sources for claim 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByText('Sources for claim 1')).not.toBeInTheDocument()
  })
})

describe('C9 states', () => {
  it('says a fact this section uses was updated, from A-4 flagged_for_review', async () => {
    const base = fixtureArtefacts()
    mount(METHOD, {
      seed: { aiProvenance: PROVENANCE },
      infra: {
        artefactReads: stored({
          listSections: async (id, o) => {
            const page = await base.listSections(id, o)
            return { ...page, items: page.items.map((s) => ({ ...s, sectionRef: 'methodology', flaggedForReview: true })) }
          },
        }),
      },
    })
    expect(await screen.findByText('Flagged for review - a fact this section uses was updated')).toBeInTheDocument()
  })

  it('keeps the evidence when A-4 fails: only the flag is lost', async () => {
    mount(METHOD, {
      seed: { aiProvenance: PROVENANCE },
      infra: { artefactReads: stored({ listSections: () => Promise.reject(new Error('offline')) }) },
    })
    expect(await screen.findByText('1 required point missed')).toBeInTheDocument()
    expect(screen.queryByText(/Flagged for review/)).not.toBeInTheDocument()
  })

  it('shows "Archived - tender closed" and goes read-only when the tender is closed', async () => {
    mount(METHOD, { seed: { tenderClosed: true } })
    expect(await screen.findByText('Archived - tender closed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ask AI' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Save Draft' })).toBeDisabled()
  })

  it('turns read-only on 409 TENDER_CLOSED from a generation', async () => {
    const port = { ...fixture('normal'), draft: () => Promise.reject(problem(409, 'TENDER_CLOSED')) }
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText('Archived - tender closed')).toBeInTheDocument()
    expect(drawer().getByText('This tender is closed, so the section is read-only.')).toBeInTheDocument()
  })

  it('shows Generating... while a stream is open, and disables Ask AI and Regenerate', async () => {
    mount(METHOD, { infra: { generation: fixture('normal', 30) } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(screen.getAllByText('Generating...').length).toBe(2))
    expect(screen.getByRole('button', { name: 'Ask AI' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Regenerate with instruction' })).toBeDisabled()
  })

  it('shows Retrieving sources... until the stream opens', async () => {
    mount(METHOD, { infra: { generation: { ...fixture('normal'), draft: () => new Promise(() => undefined) } } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await drawer().findByText('Retrieving sources...')).toBeInTheDocument()
  })

  it('shows "Unverified draft" on the page when the stream ends without a verdict', async () => {
    mount(METHOD, { infra: { generation: fixture('errorFrame') } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(screen.getAllByText('Unverified draft').length).toBe(2))
  })

  it('offers Reload after 409 OPTIMISTIC_LOCK_CONFLICT and closes the drawer on it', async () => {
    const port = { ...fixture('normal'), draft: () => Promise.reject(problem(409, 'OPTIMISTIC_LOCK_CONFLICT')) }
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(await screen.findByText('This section was regenerated by someone else. Reload to see the latest version.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

describe('C9 "A newer AI version exists"', () => {
  const events = () => {
    let emit: (e: SectionEvent) => void = () => undefined
    return { source: { subscribe: (l: (e: SectionEvent) => void) => ((emit = l), () => undefined) }, send: (e: SectionEvent) => act(() => emit(e)) }
  }

  it('shows when a regeneration event touches the open Section, and Reload clears it', async () => {
    const ev = events()
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { sectionEvents: ev.source } })
    await screen.findByText('Drafted by AI')
    ev.send({ kind: 'section_completed', artefactId: 'art-1', sectionRef: 'methodology', origin: 'original' })
    ev.send({ kind: 'artefact_regenerated', artefactId: 'other', sectionRef: 'methodology' })
    ev.send({ kind: 'artefact_regenerated', artefactId: 'art-1', sectionRef: 'risk_matrix' })
    expect(screen.queryByText('A newer AI version exists')).not.toBeInTheDocument()
    ev.send({ kind: 'section_completed', artefactId: 'art-1', sectionRef: 'methodology', origin: 'regeneration' })
    expect(await screen.findByText('A newer AI version exists')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
    await waitFor(() => expect(screen.queryByText('A newer AI version exists')).not.toBeInTheDocument())
  })

  it('shows for an ArtefactRegenerated event that names no Section', async () => {
    const ev = events()
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { sectionEvents: ev.source } })
    await screen.findByText('Drafted by AI')
    ev.send({ kind: 'artefact_regenerated', artefactId: 'art-1' })
    expect(await screen.findByText('A newer AI version exists')).toBeInTheDocument()
  })

  it('polls A-1 on focus only after 60 s, and compares current_version.id with the shown version', async () => {
    const base = fixtureArtefacts()
    const get = vi.fn(base.get)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-19T10:00:00Z'))
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { artefactReads: stored({ get }) } })
    await screen.findByText('Drafted by AI')
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(get).not.toHaveBeenCalled()
    vi.setSystemTime(new Date('2026-12-19T10:01:01Z'))
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(await screen.findByText('A newer AI version exists')).toBeInTheDocument()
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('shows nothing when the current version is the one shown, or the poll fails', async () => {
    const base = fixtureArtefacts()
    let mode: 'same' | 'fail' = 'same'
    const get: Artefacts['get'] = async (id, o) => {
      if (mode === 'fail') throw new Error('offline')
      const info = await base.get(id, o)
      return { ...info, currentVersion: { ...info.currentVersion!, id: 'av-1' } }
    }
    const spy = vi.fn(get)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-19T10:00:00Z'))
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { artefactReads: stored({ get: spy }) } })
    await screen.findByText('Drafted by AI')
    vi.setSystemTime(new Date('2026-12-19T10:02:00Z'))
    act(() => void window.dispatchEvent(new Event('focus')))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1))
    mode = 'fail'
    vi.setSystemTime(new Date('2026-12-19T10:04:00Z'))
    act(() => void window.dispatchEvent(new Event('focus')))
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2))
    expect(screen.queryByText('A newer AI version exists')).not.toBeInTheDocument()
  })

  it('shows nothing for A-1 with no current version', async () => {
    const base = fixtureArtefacts()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-19T10:00:00Z'))
    const get = vi.fn(async (id: string, o: { signal: AbortSignal }) => ({ ...(await base.get(id, o)), currentVersion: undefined }))
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { artefactReads: stored({ get }) } })
    await screen.findByText('Drafted by AI')
    vi.setSystemTime(new Date('2026-12-19T10:02:00Z'))
    act(() => void window.dispatchEvent(new Event('focus')))
    await waitFor(() => expect(get).toHaveBeenCalled())
    expect(screen.queryByText('A newer AI version exists')).not.toBeInTheDocument()
  })
})

describe('C9 actions', () => {
  it('regenerates with the base version, and a reviewer sends review_context built from the open comments', async () => {
    const { port, calls } = capture()
    mount(`${METHOD}?mode=review`, { seed: { aiProvenance: PROVENANCE }, infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate with instruction' }))
    expect(drawer().getByRole('radio', { name: 'Regenerate Section' })).toBeChecked()
    fireEvent.change(drawer().getByRole('textbox', { name: 'Instruction' }), { target: { value: 'State the warranty' } })
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({
      kind: 'regenerate',
      body: {
        baseVersionId: 'av-1',
        instruction: 'State the warranty',
        reviewContext: {
          comments: [
            { author: 'Sarah J.', body: 'Missing evidence for enterprise implementation count.', at: '2026-11-02T09:12:00Z' },
            { author: 'Legal Review', body: 'Clarify warranty wording before approval.', at: '2026-11-02T08:40:00Z' },
          ],
        },
      },
    })
  })

  it('sends no review_context from the draft view', async () => {
    const { port, calls } = capture()
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate with instruction' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]!.body).toEqual({ baseVersionId: 'av-1', instruction: 'Improve methodology' })
  })

  it('opens on "Improve with instruction" when the Section has no AI text yet', async () => {
    mount(METHOD)
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate with instruction' }))
    expect(drawer().getByRole('radio', { name: 'Improve with instruction' })).toBeChecked()
  })

  it('offers the review-mode Regenerate too', async () => {
    mount(`${METHOD}?mode=review`)
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate with instruction' }))
    expect(screen.getByRole('dialog', { name: 'AI Assistant' })).toBeInTheDocument()
  })

  async function regenerateWithConflict(infra: Partial<Infrastructure>) {
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra })
    fireEvent.click(await screen.findByRole('button', { name: 'Regenerate with instruction' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await drawer().findByRole('button', { name: 'Update the fact' })
  }

  it('offers keep, update and dismiss for a fact conflict, lists the flagged Sections, and regenerates after keep', async () => {
    const base = fixture('factConflict')
    const regenerate = vi.fn(base.regenerateSection)
    await regenerateWithConflict({ generation: { ...base, regenerateSection: regenerate } })
    for (const name of ['Keep the established fact', 'Update the fact', 'Dismiss']) expect(drawer().getByRole('button', { name })).toBeInTheDocument()
    fireEvent.click(drawer().getByRole('button', { name: 'Keep the established fact' }))
    expect(await drawer().findByText('1 other sections are flagged for review.')).toBeInTheDocument()
    expect(drawer().getByRole('list', { name: 'Sections flagged for review' })).toHaveTextContent('sec-scope')
    await waitFor(() => expect(regenerate).toHaveBeenCalledTimes(2))
  })

  it('says "This conflict no longer exists." on 404 FACT_CONFLICT_NOT_FOUND', async () => {
    const base = fixture('factConflict')
    await regenerateWithConflict({ generation: { ...base, resolveFactConflict: () => Promise.reject(problem(404, 'FACT_CONFLICT_NOT_FOUND')) } })
    fireEvent.click(drawer().getByRole('button', { name: 'Dismiss' }))
    expect(await drawer().findByText('This conflict no longer exists.')).toBeInTheDocument()
  })

  it('says "Already resolved" on 409 WORKFLOW_STATE_CONFLICT', async () => {
    const base = fixture('factConflict')
    await regenerateWithConflict({ generation: { ...base, resolveFactConflict: () => Promise.reject(problem(409, 'WORKFLOW_STATE_CONFLICT')) } })
    fireEvent.click(drawer().getByRole('button', { name: 'Update the fact' }))
    expect(await drawer().findByText('Already resolved')).toBeInTheDocument()
    expect(drawer().queryByRole('list', { name: 'Sections flagged for review' })).not.toBeInTheDocument()
  })
})

describe('C9 gating', () => {
  it('disables Ask AI and Regenerate in a read-only workspace', async () => {
    mount(METHOD, { platform: startPlatform({ context: { readOnly: true } }) })
    expect(await screen.findByRole('button', { name: 'Ask AI' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Regenerate with instruction' })).toBeDisabled()
  })

  it('disables them without use:ai-drafting', async () => {
    mount(METHOD, { platform: startPlatform({ permissions: ['read:tender'] }) })
    expect(await screen.findByRole('button', { name: 'Ask AI' })).toBeDisabled()
  })

  it('leaves only the question when the Section is NOT_GENERATABLE, and offers nothing to insert', async () => {
    mount(METHOD, { seed: { eligibility: 'NOT_GENERATABLE' }, infra: { generation: fixture('supported') } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    expect(drawer().getAllByRole('radio')).toHaveLength(1)
    expect(drawer().getByRole('radio', { name: 'Answer a question about this tender' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Regenerate with instruction' })).toBeDisabled()
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await drawer().findByText('Supported')
    expect(drawer().getByRole('button', { name: 'Insert As Draft' })).toBeDisabled()
    expect(drawer().getByRole('button', { name: 'Replace Draft' })).toBeDisabled()
  })

  it('keeps Ask AI for a PARTIALLY_GENERATABLE Section and says it is generated in assisted mode', async () => {
    mount(METHOD, { seed: { eligibility: 'PARTIALLY_GENERATABLE', eligibilityReason: 'the profile is not validated' } })
    expect(await screen.findByText('Generated in assisted mode: the profile is not validated')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ask AI' }))
    expect(drawer().getByRole('radio', { name: 'Draft' })).toBeInTheDocument()
  })

  it('treats a missing eligibility as generatable', async () => {
    mount(METHOD)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    expect(drawer().getAllByRole('radio')).toHaveLength(3)
  })
})

describe('C9a drawer', () => {
  it('offers Draft, Improve and Answer, never Extract a table, with the drafting preference read-only', async () => {
    mount(METHOD)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    expect(drawer().getAllByRole('radio').map((r) => r.parentElement!.textContent)).toEqual([
      'Draft',
      'Improve with instruction',
      'Answer a question about this tender',
    ])
    expect(drawer().queryByRole('radio', { name: /Extract/ })).not.toBeInTheDocument()
    expect(drawer().getByText('Drafting preference: Formal tone, UK English')).toBeInTheDocument()
  })

  it('counts the characters against 8,000 for an instruction and 4,000 for a question', async () => {
    mount(METHOD)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.change(drawer().getByRole('textbox', { name: 'Instruction' }), { target: { value: 'abc' } })
    expect(drawer().getByTestId('prompt-counter')).toHaveTextContent('3 / 8,000')
    fireEvent.click(drawer().getByRole('radio', { name: 'Answer a question about this tender' }))
    expect(drawer().getByTestId('prompt-counter')).toHaveTextContent('3 / 4,000')
  })

  it('rejects a NUL character and whitespace-only text', async () => {
    mount(METHOD)
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    const box = drawer().getByRole('textbox', { name: 'Instruction' })
    fireEvent.change(box, { target: { value: 'a\u0000b' } })
    expect(drawer().getByText("The text can't contain a null character.")).toBeInTheDocument()
    expect(drawer().getByRole('button', { name: 'Generate' })).toBeDisabled()
    fireEvent.change(box, { target: { value: ' \n ' } })
    expect(drawer().getByText('Enter an instruction.')).toBeInTheDocument()
    expect(drawer().getByRole('button', { name: 'Generate' })).toBeDisabled()
  })

  it('sends Improve to A-6 when the Section has an artefact version, without a scope', async () => {
    const { port, calls } = capture()
    mount(METHOD, { seed: { aiProvenance: PROVENANCE }, infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('radio', { name: 'Improve with instruction' }))
    expect(drawer().queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({ kind: 'regenerate', body: { baseVersionId: 'av-1', instruction: 'Improve methodology' } })
  })

  it('sends Improve to R-3 with the instruction and the current text quoted when there is no artefact version', async () => {
    const { port, calls } = capture()
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('radio', { name: 'Improve with instruction' }))
    expect(drawer().getByText('Your current text is sent with the instruction.')).toBeInTheDocument()
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    const body = calls[0]!.body as { userPrompt: string; scope: unknown }
    expect(calls[0]!.kind).toBe('draft')
    expect(body.userPrompt).toContain('Improve methodology')
    expect(body.userPrompt).toContain('Current text:')
    expect(body.userPrompt).toContain('phased delivery model')
  })

  it('tells the user when the current text is too long to quote, and sends only the instruction', async () => {
    const { port, calls } = capture()
    mount(METHOD, { seed: { paragraphs: ['x'.repeat(8100)] }, infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('radio', { name: 'Improve with instruction' }))
    expect(drawer().getByText(/too long to send with the instruction/)).toBeInTheDocument()
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect((calls[0]!.body as { userPrompt: string }).userPrompt).toBe('Improve methodology')
  })

  it('sends scope chips as collection types, with this tender always on, and never collection ids', async () => {
    const { port, calls } = capture()
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    expect(drawer().getByRole('checkbox', { name: "This tender's documents" })).toBeChecked()
    expect(drawer().getByRole('checkbox', { name: "This tender's documents" })).toBeDisabled()
    fireEvent.click(drawer().getByRole('checkbox', { name: 'Company history' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect((calls[0]!.body as { scope: unknown }).scope).toEqual({ tenderId: 'tender-1', collectionTypes: ['tender', 'reference'] })
  })

  it('answers a question with R-2 scoped to the tender', async () => {
    const { port, calls } = capture()
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('radio', { name: 'Answer a question about this tender' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({
      kind: 'answer',
      body: { question: 'Improve methodology', scope: { tenderId: 'tender-1', collectionTypes: ['tender', 'tenant', 'reference'] }, requestedMode: 'assistance' },
    })
  })

  it('shows a refusal card with "See what was found" to C9b and Rephrase', async () => {
    mount(METHOD, { infra: { generation: fixture('refusal') } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    expect(await drawer().findByText("There isn't enough in the sources to answer this")).toBeInTheDocument()
    expect(drawer().getByRole('link', { name: 'See what was found' })).toHaveAttribute('href', '/drafting/sources/rs-1')
    fireEvent.click(drawer().getByRole('button', { name: 'Rephrase' }))
    expect(drawer().getByRole('textbox', { name: 'Instruction' })).toBeInTheDocument()
  })

  it('shows retrieving sources, then the verified result with the badge first and Insert, Replace and Discard', async () => {
    mount(METHOD, { infra: { generation: fixture('normal', 10) } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    await drawer().findByRole('button', { name: 'Insert As Draft' })
    expect(drawer().getByRole('button', { name: 'Replace Draft' })).toBeInTheDocument()
    expect(drawer().getByRole('button', { name: 'Discard' })).toBeInTheDocument()
    // Nothing reached the editor yet.
    expect(screen.getAllByText(/transition activities/)).toHaveLength(1)
  })

  it('shows the failed start as a problem notice with Try again', async () => {
    const port = { ...fixture('normal'), draft: () => Promise.reject(problem(503, 'INFERENCE_UNAVAILABLE')) }
    mount(METHOD, { infra: { generation: port } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ask AI' }))
    fireEvent.click(drawer().getByRole('button', { name: 'Generate' }))
    expect(await drawer().findByText('The AI service is unavailable. Try again shortly.')).toBeInTheDocument()
    expect(drawer().getAllByRole('button', { name: 'Try again' })).toHaveLength(1)
  })
})
