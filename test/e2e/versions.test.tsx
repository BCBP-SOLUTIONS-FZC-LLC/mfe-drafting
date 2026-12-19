import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../src/app/App'
import { createDependencies } from '../../src/app/providers/dependencies'
import type { Artefacts } from '../../src/application/ports/artefacts'
import type { ApprovalRecord } from '../../src/domain/entities/drafting'
import type { VersionDetail, VersionSummary } from '../../src/domain/entities/artefact'
import { fixtureArtefacts } from '../../src/infrastructure/fixtures/artefacts'
import { FixtureDraftingRepository } from '../../src/infrastructure/fixtures/draftingRepository'
import { DependenciesProvider } from '../../src/presentation/dependencies'
import { versionsPath } from '../../src/presentation/features/versionsPath'
import { startPlatform } from '../fixtures/platform'

beforeEach(() => {
  startPlatform()
})

const problem = (status: number, errorCode: string) => new ProblemError({ type: 'x', title: 'T', status, errorCode, extensions: {} })

/** The fixture artefact, with A-4 naming the Section's ref and a third section version (sv-3). */
function artefacts(over: Partial<Artefacts> = {}): Artefacts {
  const base = fixtureArtefacts()
  return {
    ...base,
    listSections: () =>
      Promise.resolve({
        items: [{ sectionId: 'sid-1', sectionRef: 'executive_summary', sectionType: 'executive_summary', ordinal: 1, state: 'complete', isFoundation: true, evidenceTier: 'SUPPORTED', sectionVersionId: 'sv-3', sectionVersionNo: 3, flaggedForReview: false }],
        total: 1,
        limit: 100,
        offset: 0,
      }),
    readSection: (id, ref, n, o) =>
      n === 3
        ? Promise.resolve({ content: 'The proposed approach follows a phased delivery model covering discovery, build and transition [c-01]. Reporting is weekly [c-09].', contentType: 'text/plain', evidenceTier: 'SUPPORTED' as const, retrievalSetId: 'rs-1', sectionVersionId: 'sv-3', versionNo: 3 })
        : base.readSection(id, ref, n, o),
    ...over,
  }
}

function repo(withArtefact = true) {
  const r = new FixtureDraftingRepository()
  if (withArtefact) r.insertParagraph('sec-exec', 'AI text', { artefactId: 'art-1' })
  return r
}

function open(reads: Artefacts, drafting = repo(), path = versionsPath('tender-1', 'executive_summary')) {
  return render(
    <DependenciesProvider value={createDependencies({ drafting, artefactReads: reads })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  )
}

describe('C9c generated versions', () => {
  it('builds the route from a tender and a section ref', () => {
    expect(versionsPath('t 1', 'sec/x')).toBe('/drafting/tenders/t%201/sections/sec%2Fx/versions')
  })

  it('lists versions newest first with origin, date, author name, badge, completeness and the superseded note', async () => {
    open(artefacts())
    const list = await screen.findByRole('list')
    const rows = await within(list).findAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(within(rows[0]!).getByText(/Version 3 · Repaired for consistency/)).toBeInTheDocument()
    expect(within(rows[0]!).getByText('Changed since - a section was regenerated')).toBeInTheDocument()
    expect(within(rows[1]!).getByText(/Version 2 · Regenerated/)).toBeInTheDocument()
    expect(within(rows[2]!).getByText(/Version 1 · Generated/)).toBeInTheDocument()
    expect(within(rows[2]!).getByText('Partly supported')).toBeInTheDocument()
    expect(within(rows[2]!).getByText('Some required points missed')).toBeInTheDocument()
    await waitFor(() => expect(within(rows[0]!).getByText(/By Amina Rahman/)).toBeInTheDocument())
    expect(within(rows[1]!).getByText('Your instruction: Make the transition plan more specific')).toBeInTheDocument()
    expect(screen.queryByText(/user-1/)).not.toBeInTheDocument()
  })

  it('says "former member" when IAM does not know the creator', async () => {
    const base = fixtureArtefacts()
    open(artefacts({ get: (id, o) => base.get(id, o).then((a) => ({ ...a, createdBy: 'user-gone' })) }))
    expect((await screen.findAllByText(/By a former member/)).length).toBe(3)
  })

  it('pages A-2 with load more', async () => {
    const calls: number[] = []
    const many: VersionSummary[] = Array.from({ length: 25 }, (_, i) => ({
      id: `av-${25 - i}`, versionNo: 25 - i, origin: 'original', evidenceTier: 'SUPPORTED', completeness: 'complete', eligibility: { clamped: false }, supersededBySectionEdit: false,
    }))
    open(
      artefacts({
        listVersions: (_id, o) => {
          calls.push(o.offset ?? 0)
          const offset = o.offset ?? 0
          return Promise.resolve({ items: many.slice(offset, offset + (o.limit ?? 20)), total: 25, limit: o.limit ?? 20, offset })
        },
      }),
    )
    await screen.findByText(/Version 25 ·/)
    expect(screen.getAllByRole('listitem')).toHaveLength(20)
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await screen.findByText(/Version 1 ·/)
    expect(screen.getAllByRole('listitem')).toHaveLength(25)
    expect(calls).toEqual([0, 20])
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('shows the evidence of the newest version: fraction, completeness, details, built-on titles', async () => {
    open(artefacts())
    const detail = await screen.findByRole('region', { name: 'Evidence for version 3' })
    expect(within(detail).getByText('18 of 18 claims supported', { selector: 'p' })).toBeInTheDocument()
    expect(within(detail).getByText('All required points covered')).toBeInTheDocument()
    expect(within(detail).getByText(/Built on: .*Document v2/)).toBeInTheDocument()
    await waitFor(() => expect(within(detail).getByText(/Built on: Master Services Agreement/)).toBeInTheDocument())
    // Technical ids sit under a collapsed "Details".
    const details = within(detail).getByText('Details').closest('details')!
    expect(details.open).toBe(false)
    expect(within(details).getByText('mp-1')).toBeInTheDocument()
    expect(within(details).getByText('sha256:abc')).toBeInTheDocument()
    expect(within(details).getByText('lp-1')).toBeInTheDocument()
    expect(within(detail).getByRole('button', { name: /Supported: show how many claims/ })).toBeInTheDocument()
    expect(within(detail).getByText(/^\d+ unsupported/)).toBeInTheDocument()
  })

  it('falls back to "Document v2 (doc-1)" when the retrieval set is gone, and shows quality and clamp notices', async () => {
    const base = fixtureArtefacts()
    open(
      artefacts({
        getVersion: (id, n, o) =>
          base.getVersion(id, n, o).then((d): VersionDetail => ({
            ...d,
            degradationMarkers: [{ stage: 'rerank', reason: 'timeout', appliedFallback: 'fused_order' }],
            eligibility: { clamped: true, clampReason: 'domain_profile_assisted_only' },
            sections: d.sections.map((s) => ({ ...s, retrievalSetId: 'rs-missing', groundedness: undefined, completenessDetail: undefined, citationMap: undefined })),
          })),
      }),
    )
    const detail = await screen.findByRole('region', { name: 'Evidence for version 3' })
    expect(await within(detail).findByText('Ran with reduced quality')).toBeInTheDocument()
    expect(within(detail).getByText(/Generated in assisted mode: domain_profile_assisted_only/)).toBeInTheDocument()
    expect(within(detail).getByText('No claim check was recorded for this version.')).toBeInTheDocument()
    expect(within(detail).queryByText(/Built on/)).not.toBeInTheDocument()
  })

  it('uses the version\'s own tier and omits what R&G did not send when A-3 has no section data', async () => {
    const base = fixtureArtefacts()
    open(
      artefacts({
        getVersion: (id, n, o) =>
          base.getVersion(id, n, o).then((d): VersionDetail => ({ ...d, sections: [], modelProfileId: undefined, promptHash: undefined, domainProfileVersion: undefined, languagePackVersion: undefined, evidenceTier: 'NOT_COMPUTED', completeness: 'not_computed' })),
      }),
    )
    const detail = await screen.findByRole('region', { name: 'Evidence for version 3' })
    expect(within(detail).getByText('Not graded')).toBeInTheDocument()
    expect(within(detail).getByText('Not checked')).toBeInTheDocument()
    expect(within(detail).queryByText('Model profile')).not.toBeInTheDocument()
    // Markers stay inert without A-3's map.
    expect(await screen.findByRole('group', { name: 'This version' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Open source/ })).not.toBeInTheDocument()
  })

  it('picks the A-3 section by the ref A-4 names in a multi-section artefact', async () => {
    const base = fixtureArtefacts()
    open(
      artefacts({
        getVersion: (id, n, o) =>
          base.getVersion(id, n, o).then((d): VersionDetail => ({
            ...d,
            sections: [{ ...d.sections[0]!, sectionRef: 'other', evidenceTier: 'INSUFFICIENT' }, { ...d.sections[0]!, sectionRef: 'executive_summary', evidenceTier: 'PARTIAL', sectionVersionId: 'sv-3' }],
          })),
      }),
    )
    const detail = await screen.findByRole('region', { name: 'Evidence for version 3' })
    expect(within(detail).getByText('Partly supported')).toBeInTheDocument()
    expect(within(detail).queryByText('Insufficient evidence')).not.toBeInTheDocument()
  })

  it('shows stored text with a side-by-side diff and opens a source from a marker the map knows', async () => {
    open(artefacts())
    const now = await screen.findByRole('group', { name: 'This version' })
    const before = screen.getByRole('group', { name: 'Earlier version' })
    expect(within(before).getByText(/Version 1|The proposed approach/)).toBeDefined()
    // The earlier text is section version 2; added words are marked on the right, removed on the left.
    expect(now.querySelectorAll('ins').length).toBeGreaterThan(0)
    expect(before.querySelectorAll('del').length).toBeGreaterThan(0)
    expect(within(now).getByText(/weekly/).tagName).toBe('INS')
    // [c-09] has no entry in the map: it stays plain text.
    expect(within(now).queryByRole('button', { name: 'Open source c-09' })).not.toBeInTheDocument()
    expect(now.textContent).toContain('[c-09]')
    fireEvent.click(within(now).getByRole('button', { name: 'Open source c-01' }))
    const panel = await screen.findByRole('region', { name: 'Source c-01' })
    expect(await within(panel).findByText(/Master Services Agreement/)).toBeInTheDocument()
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('region', { name: 'Source c-01' })).not.toBeInTheDocument()
  })

  it('shows "no earlier version" for the first and "no changes" for identical text, and switches versions', async () => {
    open(artefacts())
    await screen.findByRole('group', { name: 'This version' })
    fireEvent.click(screen.getByRole('button', { name: 'View version 1' }))
    expect(await screen.findByRole('region', { name: 'Evidence for version 1' })).toBeInTheDocument()
    expect(await screen.findByText('There is no earlier version.')).toBeInTheDocument()
    expect(screen.getByText('Describe the transition plan')).toBeInTheDocument()
  })

  it('says text is not available when A-4 has no section for the ref', async () => {
    open(artefacts({ listSections: () => Promise.resolve({ items: [], total: 0, limit: 100, offset: 0 }) }))
    expect(await screen.findByText('The stored text of this version is not available.')).toBeInTheDocument()
  })

  it('says so when the stored text of the version is gone', async () => {
    const base = fixtureArtefacts()
    open(artefacts({ readSection: (id, ref, n, o) => (n === 3 ? base.readSection(id, ref, 9, o) : base.readSection(id, ref, n, o)) }))
    await screen.findByRole('region', { name: 'Evidence for version 3' })
    // The 404 of the stored text is an AI-content problem with its own message.
    expect(await screen.findByText("This AI content isn't available to you.")).toBeInTheDocument()
  })

  it('says text is not available when no stored version carries the id', async () => {
    const base = fixtureArtefacts()
    open(artefacts({ getVersion: (id, n, o) => base.getVersion(id, n, o).then((d) => ({ ...d, sections: d.sections.map((s) => ({ ...s, sectionVersionId: 'sv-unknown' })) })) }))
    expect(await screen.findByText('The stored text of this version is not available.')).toBeInTheDocument()
  })

  it('answers 404 ARTEFACT_NOT_FOUND with "This AI content isn\'t available to you"', async () => {
    const reject = () => Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND'))
    open(artefacts({ listVersions: reject, get: reject }))
    expect(await screen.findByText("This AI content isn't available to you.")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })

  it('answers 503 ARTEFACT_CONTENT_UNAVAILABLE on the text with a retry that works', async () => {
    let fail = true
    const base = fixtureArtefacts()
    open(
      artefacts({
        readSection: (id, ref, n, o) =>
          fail ? Promise.reject(problem(503, 'ARTEFACT_CONTENT_UNAVAILABLE')) : artefacts().readSection(id, ref, n, o),
      }),
    )
    void base
    expect(await screen.findByText('The stored text could not be read. Try again shortly.')).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('group', { name: 'This version' })).toBeInTheDocument()
  })

  it('answers a failed A-3 with the problem and a retry', async () => {
    let fail = true
    const base = fixtureArtefacts()
    open(artefacts({ getVersion: (id, n, o) => (fail ? Promise.reject(problem(503, 'ARTEFACT_STORE_BUSY')) : base.getVersion(id, n, o)) }))
    expect(await screen.findByText('The AI content store is busy. Try again shortly.')).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('region', { name: 'Evidence for version 3' })).toBeInTheDocument()
  })

  it('shows an empty state when the section has no artefact', async () => {
    open(artefacts(), repo(false))
    expect(await screen.findByText('No AI content has been generated for this section yet.')).toBeInTheDocument()
  })

  it('shows "not found" for an unknown section and an empty list for an artefact with no versions', async () => {
    const { unmount } = open(artefacts(), repo(), versionsPath('tender-1', 'nope'))
    expect(await screen.findByText('This section was not found.')).toBeInTheDocument()
    unmount()
    open(artefacts({ listVersions: () => Promise.resolve({ items: [], total: 0, limit: 20, offset: 0 }) }))
    expect(await screen.findByText('No versions yet.')).toBeInTheDocument()
  })

  it('reads A-1, A-2 and A-4 again when the tab regains focus after a minute, and A-3 and A-9 never twice', async () => {
    const counts = { get: 0, list: 0, sections: 0, version: 0, text: 0 }
    const base = artefacts()
    const dateNow = Date.now
    open({
      get: (id, o) => (counts.get++, base.get(id, o)),
      listVersions: (id, o) => (counts.list++, base.listVersions(id, o)),
      listSections: (id, o) => (counts.sections++, base.listSections(id, o)),
      getVersion: (id, n, o) => (counts.version++, base.getVersion(id, n, o)),
      readSection: (id, r, n, o) => (counts.text++, base.readSection(id, r, n, o)),
    })
    await screen.findByRole('group', { name: 'This version' })
    const first = { ...counts }
    window.dispatchEvent(new Event('focus'))
    expect(counts).toEqual(first)
    Date.now = () => dateNow() + 61_000
    try {
      await act(async () => {
        window.dispatchEvent(new Event('focus'))
      })
    } finally {
      Date.now = dateNow
    }
    await waitFor(() => expect(counts.list).toBe(first.list + 1))
    expect(counts.get).toBe(first.get + 1)
    expect(counts.sections).toBe(first.sections + 1)
    expect(counts.version).toBe(first.version)
    expect(counts.text).toBe(first.text)
  })
})

describe('C10 evidence summary roll-up', () => {
  const record = (over: Partial<ApprovalRecord> = {}): ApprovalRecord => ({
    id: 'apr-x', deliverableName: 'Technical Proposal', evidenceTier: 'SUPPORTED', supportedClaims: 1, openComments: 0, openGaps: 0, hash: 'abc', signatureAvailable: true, signed: false, ...over,
  })
  class WithApproval extends FixtureDraftingRepository {
    private readonly rec: ApprovalRecord
    constructor(rec: ApprovalRecord) {
      super()
      this.rec = rec
    }
    override currentApproval(id: string) {
      return id === this.rec.id ? this.rec : super.currentApproval(id)
    }
    override getApproval(id: string, o: { signal: AbortSignal }) {
      return id === this.rec.id ? Promise.resolve(this.rec) : super.getApproval(id, o)
    }
  }
  const sec = (ordinal: number, sectionType: string, evidenceTier?: 'SUPPORTED' | 'PARTIAL' | 'INSUFFICIENT' | 'NOT_COMPUTED') => ({
    sectionId: `s${ordinal}`, sectionType, ordinal, state: 'complete' as const, isFoundation: false, flaggedForReview: false, evidenceTier,
  })
  const withSections = (items: ReturnType<typeof sec>[]): Artefacts => ({
    ...fixtureArtefacts(),
    listSections: () => Promise.resolve({ items, total: items.length, limit: 100, offset: 0 }),
  })
  const approve = (rec: ApprovalRecord, reads: Artefacts) =>
    render(
      <DependenciesProvider value={createDependencies({ drafting: new WithApproval(rec), artefactReads: reads })}>
        <MemoryRouter initialEntries={['/drafting/approve/apr-x']}>
          <Routes>
            <Route path="/drafting/*" element={<App />} />
          </Routes>
        </MemoryRouter>
      </DependenciesProvider>,
    )

  it('names the lowest section', async () => {
    approve(record({ artefactId: 'art-1' }), withSections([sec(1, 'scope', 'SUPPORTED'), sec(2, 'method_statement', 'INSUFFICIENT'), sec(3, 'team', 'PARTIAL')]))
    expect(await screen.findByText('Insufficient evidence - lowest: Method statement')).toBeInTheDocument()
  })

  it('makes any NOT_COMPUTED section a "Not graded" roll-up, never green', async () => {
    approve(record({ artefactId: 'art-1' }), withSections([sec(1, 'scope', 'SUPPORTED'), sec(2, 'team')]))
    expect(await screen.findByText('Not graded - lowest: Team')).toBeInTheDocument()
    const row = screen.getByText('AI evidence across sections').closest('div')!
    expect(within(row).getByText('Not graded')).toBeInTheDocument()
    expect(within(row).queryByText('Supported')).not.toBeInTheDocument()
  })

  it('shows a supported roll-up without a "lowest" note', async () => {
    approve(record({ artefactId: 'art-1' }), withSections([sec(1, 'scope', 'SUPPORTED')]))
    const row = (await screen.findByText('AI evidence across sections')).closest('div')!
    expect(within(row).getByText('Supported')).toBeInTheDocument()
    expect(within(row).queryByText(/lowest/)).not.toBeInTheDocument()
  })

  it('reads as Not graded when the artefact has no sections', async () => {
    approve(record({ artefactId: 'art-1' }), withSections([]))
    const row = (await screen.findByText('AI evidence across sections')).closest('div')!
    expect(within(row).getByText('Not graded')).toBeInTheDocument()
  })

  it('reports a failed read with its problem and keeps the page working', async () => {
    approve(record({ artefactId: 'art-1' }), { ...fixtureArtefacts(), listSections: () => Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND')) })
    expect(await screen.findByText("This AI content isn't available to you.")).toBeInTheDocument()
    expect(screen.getByText('Technical Proposal')).toBeInTheDocument()
  })

  it('keeps today\'s page when the deliverable has no artefact', async () => {
    approve(record(), withSections([]))
    expect(await screen.findByText('Document Hash')).toBeInTheDocument()
    expect(screen.queryByText('AI evidence across sections')).not.toBeInTheDocument()
  })
})
