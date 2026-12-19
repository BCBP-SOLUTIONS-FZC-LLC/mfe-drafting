import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it } from 'vitest'
import { ArtefactReader } from '../../../src/application/use-cases/artefacts'
import { findSection, listAllSections, locateSectionText, storedRef } from '../../../src/application/use-cases/versionText'
import type { ArtefactSection } from '../../../src/domain/entities/artefact'
import { fixtureArtefacts } from '../../../src/infrastructure/fixtures/artefacts'

const problem = (status: number, errorCode: string) => new ProblemError({ type: 'x', title: 'T', status, errorCode, extensions: {} })
const signal = new AbortController().signal

describe('locateSectionText', () => {
  const reader = () => new ArtefactReader(fixtureArtefacts())

  it('finds the section version number from its id and reads the version before it', async () => {
    const r = await locateSectionText(reader(), 'art-1', 'sec-method', 2, 'sv-2')
    expect(r?.sectionVersionNo).toBe(2)
    expect(r?.current.content).toMatch(/discovery, build and transition/)
    expect(r?.prior?.versionNo).toBe(1)
  })

  it('walks down past newer section versions and has no prior for the first', async () => {
    const r = await locateSectionText(reader(), 'art-1', 'sec-method', 2, 'sv-1')
    expect(r?.sectionVersionNo).toBe(1)
    expect(r?.prior).toBeUndefined()
  })

  it('takes the newest when the version names no section version id', async () => {
    expect((await locateSectionText(reader(), 'art-1', 'sec-method', 2, undefined))?.sectionVersionNo).toBe(2)
  })

  it('resolves undefined when no stored version carries the id', async () => {
    expect(await locateSectionText(reader(), 'art-1', 'sec-method', 2, 'sv-9')).toBeUndefined()
  })

  it('lets a missing prior pass but not any other failure', async () => {
    const port = fixtureArtefacts()
    const missing = new ArtefactReader({ ...port, readSection: (id, ref, n, o) => (n === 1 ? Promise.reject(problem(404, 'ARTEFACT_NOT_FOUND')) : port.readSection(id, ref, n, o)) })
    expect((await locateSectionText(missing, 'art-1', 'sec-method', 2, 'sv-2'))?.prior).toBeUndefined()
    const down = new ArtefactReader({ ...port, readSection: (id, ref, n, o) => (n === 1 ? Promise.reject(problem(503, 'ARTEFACT_CONTENT_UNAVAILABLE')) : port.readSection(id, ref, n, o)) })
    await expect(locateSectionText(down, 'art-1', 'sec-method', 2, 'sv-2')).rejects.toMatchObject({ errorCode: 'ARTEFACT_CONTENT_UNAVAILABLE' })
    await expect(locateSectionText(reader(), 'nope', 'sec-method', 2, 'sv-2')).rejects.toMatchObject({ errorCode: 'ARTEFACT_NOT_FOUND' })
  })
})

describe('listAllSections and findSection', () => {
  const sec = (sectionId: string, sectionRef?: string): ArtefactSection => ({ sectionId, sectionRef, sectionType: 't', ordinal: 1, state: 'complete', isFoundation: false, flaggedForReview: false })

  it('reads every page of A-4', async () => {
    const items = Array.from({ length: 230 }, (_, i) => sec(`s${i}`))
    const reader = new ArtefactReader({
      ...fixtureArtefacts(),
      listSections: (_id, o) => Promise.resolve({ items: items.slice(o.offset ?? 0, (o.offset ?? 0) + (o.limit ?? 0)), total: 230, limit: o.limit ?? 0, offset: o.offset ?? 0 }),
    })
    expect(await listAllSections(reader, 'art-1', signal)).toHaveLength(230)
  })

  it('stops on an empty page even when the total claims more', async () => {
    const reader = new ArtefactReader({ ...fixtureArtefacts(), listSections: () => Promise.resolve({ items: [], total: 5, limit: 100, offset: 0 }) })
    expect(await listAllSections(reader, 'art-1', signal)).toEqual([])
  })

  it('matches by tender ref, by section id, or takes the only section', () => {
    const a = sec('id-a', 'ref-a')
    const b = sec('id-b')
    expect(findSection([a, b], 'ref-a')).toBe(a)
    expect(findSection([a, b], 'id-b')).toBe(b)
    expect(findSection([a, b], 'other')).toBeUndefined()
    expect(findSection([a], 'other')).toBe(a)
    expect(storedRef(a)).toBe('ref-a')
    expect(storedRef(b)).toBe('id-b')
  })
})
