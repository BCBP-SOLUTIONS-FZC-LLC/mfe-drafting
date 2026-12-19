import { describe, expect, it, vi } from 'vitest'
import { ArtefactReader } from '../../../src/application/use-cases/artefacts'
import { fixtureArtefacts } from '../../../src/infrastructure/fixtures/artefacts'

const o = { signal: new AbortController().signal }

describe('ArtefactReader', () => {
  it('keeps A-9 text and A-3 versions for the session but always re-reads the lists', async () => {
    const port = fixtureArtefacts()
    const readSection = vi.spyOn(port, 'readSection')
    const getVersion = vi.spyOn(port, 'getVersion')
    const get = vi.spyOn(port, 'get')
    const listVersions = vi.spyOn(port, 'listVersions')
    const listSections = vi.spyOn(port, 'listSections')
    const r = new ArtefactReader(port)
    await r.readSection('art-1', 'sec-method', 2)
    await r.readSection('art-1', 'sec-method', 2)
    await r.readSection('art-1', 'sec-method', 1)
    await r.getVersion('art-1', 2)
    await r.getVersion('art-1', 2)
    await r.get('art-1', o)
    await r.get('art-1', o)
    await r.listVersions('art-1', o)
    await r.listSections('art-1', o)
    expect(readSection).toHaveBeenCalledTimes(2)
    expect(getVersion).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledTimes(2)
    expect(listVersions).toHaveBeenCalledTimes(1)
    expect(listSections).toHaveBeenCalledTimes(1)
  })

  it('does not keep a failed read, so a retry reads again', async () => {
    const port = fixtureArtefacts()
    const getVersion = vi.spyOn(port, 'getVersion')
    const r = new ArtefactReader(port)
    await expect(r.getVersion('art-1', 9)).rejects.toMatchObject({ errorCode: 'ARTEFACT_NOT_FOUND' })
    await expect(r.getVersion('art-1', 9)).rejects.toBeDefined()
    expect(getVersion).toHaveBeenCalledTimes(2)
  })
})
