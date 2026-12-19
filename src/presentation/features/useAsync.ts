import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useLayoutEffect, useRef } from 'react'
import type { DraftingScreen } from '../../application/ports/telemetry'
import { useDependencies } from '../dependencies'

export type Async<T> = { data?: T; error?: unknown; loading: boolean; reload: () => void }

/**
 * One read through TanStack Query (the constitution's server-state rule). `name` is the query's identity: two call
 * sites that read the same thing give the same name and key, so they share one fetch and its cache; two that read
 * different things must not. `screen` (optional) reports the read as a screen load. `key` names what is read within it; `load` undefined means nothing to read.
 *
 * The error is kept (a ProblemError is shown by code) and is cleared while a reload is under way. A newer read or
 * leaving the page aborts the older one through the query's signal; the data of the last good read stays while a
 * reload is under way, also across a change of `key`.
 */
export function useAsync<T>(name: string, load: ((signal: AbortSignal) => Promise<T>) | undefined, key: string, screen?: DraftingScreen): Async<T> {
  const { telemetry } = useDependencies()
  const reads = useRef(0)
  // `load` is a new closure on every render; the query reads the latest one.
  const latest = useRef(load)
  useLayoutEffect(() => {
    latest.current = load
  })
  // A read may legitimately settle on `undefined`, which a query refuses: keep it in a box.
  const query = useQuery<{ value: T }>({
    queryKey: ['drafting', name, key],
    queryFn: async ({ signal }) => {
      // With a `screen`, a finished read (not one that was aborted) is reported on the telemetry port.
      const trigger = reads.current++ === 0 ? 'initial' : 'refresh'
      const started = performance.now()
      const finished = (outcome: 'success' | 'error') => {
        if (screen && !signal.aborted) telemetry.screenLoadFinished({ screen, trigger, outcome, seconds: (performance.now() - started) / 1000 })
      }
      try {
        const read = latest.current!
        const value = await (screen ? telemetry.span('drafting.screen.load', () => read(signal), { screen, trigger }) : read(signal))
        finished('success')
        return { value }
      } catch (error) {
        finished('error')
        throw error
      }
    },
    enabled: load !== undefined,
    placeholderData: keepPreviousData,
  })
  return {
    data: query.data?.value,
    error: query.isFetching ? undefined : (query.error ?? undefined),
    loading: load !== undefined && query.isFetching,
    reload: () => void query.refetch(),
  }
}
