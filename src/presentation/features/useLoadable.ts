import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { DraftingScreen, DraftingTelemetry } from '../../application/ports/telemetry'

/** A load's result for the UI: the data once loaded, whether the last load failed, and a retry. */
export type Loadable<T> = {
  data: T | undefined
  failed: boolean
  retry: () => void
}

/**
 * `load` through TanStack Query, keyed by the screen and `deps`. A finished load (not one a newer load aborted) is reported on the
 * injected telemetry port. Other exceptions go to the error boundary.
 */
export function useLoadable<T>(
  screen: DraftingScreen,
  load: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
  telemetry: DraftingTelemetry,
): Loadable<T> {
  const attempt = useRef(0)
  const latest = useRef(load)
  useLayoutEffect(() => {
    latest.current = load
  })
  const { data: boxed, error, isFetching, refetch } = useQuery<{ value: T }>({
    queryKey: ['drafting', 'screen', screen, ...deps],
    queryFn: ({ signal }) => {
      const trigger = attempt.current === 0 ? 'initial' : 'refresh'
      attempt.current += 1
      const started = performance.now()
      return telemetry.span('drafting.screen.load', () => latest.current(signal), { screen, trigger }).then(
        (value) => {
          if (!signal.aborted) telemetry.screenLoadFinished({ screen, trigger, outcome: 'success', seconds: (performance.now() - started) / 1000 })
          return { value }
        },
        (err: unknown) => {
          if (!signal.aborted) telemetry.screenLoadFinished({ screen, trigger, outcome: 'error', seconds: (performance.now() - started) / 1000 })
          throw err
        },
      )
    },
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    if (error) telemetry.log('warn', `drafting ${screen} failed to load`, { error })
  }, [error, screen, telemetry])

  const data = boxed?.value
  return { data, failed: error !== null && !isFetching, retry: () => void refetch() }
}
