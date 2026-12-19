import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../../src/app/App'
import { createDependencies } from '../../../src/app/providers/dependencies'
import { fakeTelemetry } from '../../fixtures/platform'
import { DependenciesProvider } from '../../../src/presentation/dependencies'
import { useAsync } from '../../../src/presentation/features/useAsync'

const telemetry = fakeTelemetry()
const deps = createDependencies({ telemetry })
function Wrapper({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  return (
    <QueryClientProvider client={client}>
      <DependenciesProvider value={deps}>{children}</DependenciesProvider>
    </QueryClientProvider>
  )
}
const render = <T,>(cb: () => T) => renderHook(cb, { wrapper: Wrapper })

describe('useAsync (TanStack Query)', () => {
  it('loads, then reports data without an error', async () => {
    const { result } = render(() => useAsync('x', async () => 'a', 'k'))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.data).toBe('a'))
    expect(result.current).toMatchObject({ loading: false, error: undefined })
  })

  it('keeps a read that settles on undefined', async () => {
    const load = vi.fn(async () => undefined)
    const { result } = render(() => useAsync('x', load, 'k'))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current).toMatchObject({ data: undefined, error: undefined })
  })

  it('reads nothing while `load` is undefined', async () => {
    const { result } = render(() => useAsync<string>('x', undefined, 'k'))
    expect(result.current).toMatchObject({ loading: false, data: undefined })
  })

  it('keeps the error, hides it during a reload, and shows the last good data across a failed one', async () => {
    let fail = false
    const { result } = render(() => useAsync('x', async () => { if (fail) throw new Error('boom'); return 'good' }, 'k'))
    await waitFor(() => expect(result.current.data).toBe('good'))
    fail = true
    act(() => result.current.reload())
    await waitFor(() => expect((result.current.error as Error)?.message).toBe('boom'))
    expect(result.current.data).toBe('good')
    fail = false
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.error).toBeUndefined())
  })

  it('keeps the previous data while a new key loads', async () => {
    const { result, rerender } = renderHook(({ k }) => useAsync('x', async () => k, k), { wrapper: Wrapper, initialProps: { k: 'one' } })
    await waitFor(() => expect(result.current.data).toBe('one'))
    rerender({ k: 'two' })
    expect(result.current.data).toBe('one')
    await waitFor(() => expect(result.current.data).toBe('two'))
  })

  it('shares one fetch between call sites with the same name and key, and not across names', async () => {
    const load = vi.fn(async () => 'v')
    const { result } = render(() => [useAsync('same', load, 'k'), useAsync('same', load, 'k'), useAsync('other', load, 'k')] as const)
    await waitFor(() => expect(result.current.every((r) => r.data === 'v')).toBe(true))
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('reports a finished read as a screen load only when given a screen', async () => {
    telemetry.screenLoadFinished.mockClear()
    const quiet = render(() => useAsync('q', async () => 1, 'k'))
    await waitFor(() => expect(quiet.result.current.data).toBe(1))
    expect(telemetry.screenLoadFinished).not.toHaveBeenCalled()

    const loud = render(() => useAsync('v', async () => 1, 'k', 'versions'))
    await waitFor(() => expect(loud.result.current.data).toBe(1))
    expect(telemetry.screenLoadFinished).toHaveBeenCalledWith(expect.objectContaining({ screen: 'versions', trigger: 'initial', outcome: 'success' }))
    act(() => loud.result.current.reload())
    await waitFor(() => expect(telemetry.screenLoadFinished).toHaveBeenCalledWith(expect.objectContaining({ trigger: 'refresh' })))
  })

  it('reports a failed read as an error', async () => {
    telemetry.screenLoadFinished.mockClear()
    const { result } = render(() => useAsync('f', async () => { throw new Error('x') }, 'k', 'versions'))
    await waitFor(() => expect(result.current.error).toBeDefined())
    expect(telemetry.screenLoadFinished).toHaveBeenCalledWith(expect.objectContaining({ screen: 'versions', outcome: 'error' }))
  })
})

describe('useAsync retry and workspace cache', () => {
  it('retries a read once after a fault that may pass, and not after a 4xx answer', async () => {
    const flaky = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue('ok')
    const a = renderHook(() => useAsync('retry-ok', flaky, 'k'), { wrapper: Wrapper })
    await waitFor(() => expect(a.result.current.data).toBe('ok'))
    expect(flaky).toHaveBeenCalledTimes(2)

    const { ProblemError } = await import('@bcbp-solutions-fzc-llc/frontend-sdk/problem')
    const missing = vi.fn().mockRejectedValue(new ProblemError({ type: 'x', title: 'T', status: 404, errorCode: 'NOT_FOUND', extensions: {} }))
    const b = renderHook(() => useAsync('retry-404', missing, 'k'), { wrapper: Wrapper })
    await waitFor(() => expect(b.result.current.error).toBeDefined())
    expect(missing).toHaveBeenCalledTimes(1)
  })
})
