import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { fakeTelemetry } from '../../fixtures/platform'
import { createDependencies } from '../../../src/app/providers/dependencies'
import type { SearchRequest } from '../../../src/domain/entities/search'
import { DependenciesProvider } from '../../../src/presentation/dependencies'
import { useSearch } from '../../../src/presentation/features/useSearch'

const request = { query: 'x' } as unknown as SearchRequest

function setup(run: () => Promise<unknown>) {
  const telemetry = fakeTelemetry()
  const { screenLoadFinished } = telemetry
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DependenciesProvider value={createDependencies({ search: { run } as never, telemetry })}>{children}</DependenciesProvider>
  )
  return { screenLoadFinished, hook: renderHook(() => useSearch(), { wrapper }) }
}

describe('useSearch telemetry (screen "search")', () => {
  it('counts a finished search as a success', async () => {
    const { screenLoadFinished, hook } = setup(async () => ({ results: [] }))
    act(() => hook.result.current.run(request))
    await waitFor(() => expect(hook.result.current.state.status).toBe('done'))
    expect(screenLoadFinished).toHaveBeenCalledWith(expect.objectContaining({ screen: 'search', trigger: 'initial', outcome: 'success' }))
  })

  it('counts a failed search as an error', async () => {
    const { screenLoadFinished, hook } = setup(async () => {
      throw new Error('x')
    })
    act(() => hook.result.current.run(request))
    await waitFor(() => expect(hook.result.current.state.status).toBe('failed'))
    expect(screenLoadFinished).toHaveBeenCalledWith(expect.objectContaining({ screen: 'search', outcome: 'error' }))
  })

  it('counts nothing for a search a newer one superseded', async () => {
    let release!: () => void
    const { screenLoadFinished, hook } = setup(() => new Promise((r) => (release = () => r({}))))
    act(() => hook.result.current.run(request))
    hook.unmount()
    release()
    await Promise.resolve()
    expect(screenLoadFinished).not.toHaveBeenCalled()
  })
})
