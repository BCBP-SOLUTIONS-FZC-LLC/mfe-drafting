import { useEffect, useRef } from 'react'
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { useApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { DraftingScreen, DraftingTelemetry } from '../../application/ports/telemetry'
import { APP_ID } from '../../shared/constants/app'

/** A load's result for the UI: the data once loaded, whether the last load failed, and a retry. */
export type Loadable<T> = {
  data: T | undefined
  failed: boolean
  retry: () => void
}

/**
 * `load` through the SDK's useApi. A finished load (not one a newer load aborted) is reported on the
 * injected telemetry port. Other exceptions go to the error boundary.
 */
export function useLoadable<T>(
  screen: DraftingScreen,
  load: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
  telemetry: DraftingTelemetry,
): Loadable<T> {
  const attempt = useRef(0)
  const { data, error, loading, reload } = useApi<T>((_api, signal) => {
    const trigger = attempt.current === 0 ? 'initial' : 'refresh'
    attempt.current += 1
    const started = performance.now()
    return load(signal).then(
      (value) => {
        if (!signal.aborted) telemetry.screenLoadFinished({ screen, trigger, outcome: 'success', seconds: (performance.now() - started) / 1000 })
        return value
      },
      (err: unknown) => {
        if (!signal.aborted) telemetry.screenLoadFinished({ screen, trigger, outcome: 'error', seconds: (performance.now() - started) / 1000 })
        throw err
      },
    )
  }, deps)

  useEffect(() => {
    if (error) getLogger({ mfe: APP_ID }).warn(`drafting ${screen} failed to load`, { error })
  }, [error, screen])

  return { data, failed: error !== undefined && !loading, retry: reload }
}
