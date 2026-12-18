import { describe, expect, it, vi } from 'vitest'
import type { RetrievalSets } from '../../../src/application/ports/retrievalSets'
import { RetrievalSetCache } from '../../../src/application/use-cases/retrievalSets'
import { FIXTURE_SETS } from '../../../src/infrastructure/fixtures/retrievalSets'

describe('RetrievalSetCache', () => {
  it('reads a set once per session, and again on refresh', async () => {
    const get = vi.fn(async () => FIXTURE_SETS['rs-1']!)
    const cache = new RetrievalSetCache({ get } as RetrievalSets)
    await cache.get('rs-1')
    await cache.get('rs-1')
    expect(get).toHaveBeenCalledTimes(1)
    await cache.refresh('rs-1')
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('does not keep a failed read', async () => {
    const get = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(FIXTURE_SETS['rs-1']!)
    const cache = new RetrievalSetCache({ get } as RetrievalSets)
    await expect(cache.get('rs-1')).rejects.toThrow('down')
    await Promise.resolve()
    await expect(cache.get('rs-1')).resolves.toMatchObject({ id: 'rs-1' })
    expect(get).toHaveBeenCalledTimes(2)
  })
})
