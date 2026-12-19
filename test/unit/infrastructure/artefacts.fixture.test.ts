import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it } from 'vitest'
import { fixtureArtefacts } from '../../../src/infrastructure/fixtures/artefacts'

const o = { signal: new AbortController().signal }

describe('fixture artefacts', () => {
  const a = fixtureArtefacts()

  it('serves the artefact the fixture streams produce, newest version first', async () => {
    expect((await a.get('art-1', o)).currentVersion?.versionNo).toBe(3)
    const page = await a.listVersions('art-1', { ...o, limit: 2, offset: 1 })
    expect(page.items.map((v) => v.versionNo)).toEqual([2, 1])
    expect(page.total).toBe(3)
    expect((await a.listVersions('art-1', o)).items).toHaveLength(3)
  })

  it('serves a version in full, its sections and its text', async () => {
    const v1 = await a.getVersion('art-1', 1, o)
    expect(v1.sections[0].groundedness?.claims.some((c) => c.outcome === 'miscited')).toBe(true)
    const v2 = await a.getVersion('art-1', 2, o)
    expect(v2.sections[0].completenessDetail?.missedItems).toEqual([])
    expect((await a.listSections('art-1', o)).items.map((s) => s.state)).toEqual(['complete', 'gap'])
    expect((await a.readSection('art-1', 'sec-method', 1, o)).evidenceTier).toBe('PARTIAL')
    expect((await a.readSection('art-1', 'sec-method', 2, o)).content).toContain('[c-01]')
  })

  it('answers 404 ARTEFACT_NOT_FOUND for anything else', async () => {
    for (const read of [a.get('x', o), a.listVersions('x', o), a.getVersion('x', 1, o), a.getVersion('art-1', 9, o), a.listSections('x', o), a.readSection('art-1', 'r', 9, o)]) {
      await expect(read).rejects.toBeInstanceOf(ProblemError)
      await expect(read).rejects.toMatchObject({ errorCode: 'ARTEFACT_NOT_FOUND' })
    }
  })
})
