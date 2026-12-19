import { useCallback, useEffect, useRef, useState } from 'react'
import { isProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { RunEventGate } from '../../application/use-cases/runEvents'
import type { Run } from '../../domain/entities/run'
import { pollIntervalMs } from '../../domain/rules/run'
import { useDependencies } from '../dependencies'

/** A page left in the background for longer than this reads the stored artefact again when it returns (spec: focus after 60 s). */
export const REFOCUS_REFETCH_MS = 60_000

export type RunState = {
  /** The last W-2 read that succeeded. Kept while a later read fails, so the screen never blanks. */
  run: Run | undefined
  /** The last read's failure, cleared by the next success. A 403 or 404 ends polling. */
  error: unknown
  /** Reads W-2 now (after an action or an event). */
  refetch: () => void
  /** Counts the reasons to read the artefact (A-1, A-4) again: accepted events and a page that came back after a while. */
  revision: number
}

const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'

/**
 * W-2 for one run, kept fresh (C11): by polling first, which alone keeps the screen correct, and by gateway events
 * when that port delivers any (each accepted event reads W-2 again; `onResync` does too). The interval rule lives in
 * `pollIntervalMs`. A failed read slows polling to 30 s (the 503 WORKFLOW_ENGINE_UNAVAILABLE back-off); a 403 or 404
 * is an answer and stops it. Polling stops on its own when the run ends.
 */
export function useRun(generationId: string): RunState {
  const { runs, runEvents, telemetry } = useDependencies()
  const [state, setState] = useState<{ run?: Run; error?: unknown }>({})
  const [revision, setRevision] = useState(0)
  const reload = useRef<() => void>(() => undefined)

  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let latest: Run | undefined
    let backedOff = false
    let stopped = false
    let reading = false
    let again = false
    let hiddenAt: number | undefined
    let reads = 0
    let unsubscribe: (() => void) | undefined
    let subscribedTo: string | undefined

    const schedule = () => {
      clearTimeout(timer)
      timer = undefined
      if (stopped || !latest) {
        // No run yet: only a retryable failure keeps trying.
        if (!stopped && !latest) timer = setTimeout(() => void read(), 30_000)
        return
      }
      const ms = pollIntervalMs(latest.status, { visible: visible(), backedOff })
      if (ms !== null) timer = setTimeout(() => void read(), ms)
    }

    const subscribe = (run: Run) => {
      if (subscribedTo === run.artefactId) return
      unsubscribe?.()
      subscribedTo = run.artefactId
      const gate = new RunEventGate({ generationId, artefactId: run.artefactId })
      unsubscribe = runEvents.subscribe(
        { generationId, artefactId: run.artefactId },
        {
          onEvent: (e) => {
            if (!gate.accept(e)) return
            setRevision((n) => n + 1)
            void read()
          },
          onResync: () => {
            setRevision((n) => n + 1)
            void read()
          },
        },
      )
    }

    const read = async () => {
      if (stopped) return
      if (reading) {
        again = true
        return
      }
      reading = true
      clearTimeout(timer)
      const trigger = reads++ === 0 ? 'initial' : 'refresh'
      const started = performance.now()
      const finished = (outcome: 'success' | 'error') => telemetry.screenLoadFinished({ screen: 'run', trigger, outcome, seconds: (performance.now() - started) / 1000 })
      try {
        const run = await telemetry.span('drafting.run.read', () => runs.get(generationId, { signal: controller.signal }), { trigger })
        if (controller.signal.aborted) return
        finished('success')
        latest = run
        backedOff = false
        setState({ run })
        subscribe(run)
      } catch (error) {
        if (controller.signal.aborted) return
        // A 403 or 404 is an answer, not a fault: it ends polling and counts as a finished load.
        const answer = isProblemError(error) && (error.status === 403 || error.status === 404)
        finished(answer ? 'success' : 'error')
        setState((s) => ({ ...s, error }))
        if (answer) stopped = true
        else backedOff = true
      } finally {
        reading = false
      }
      if (again) {
        again = false
        void read()
        return
      }
      schedule()
    }

    const onVisibility = () => {
      if (!visible()) {
        hiddenAt = Date.now()
        // A timer already set for a fast status must not fire while the page is hidden.
        if (!reading) schedule()
        return
      }
      if (hiddenAt !== undefined && Date.now() - hiddenAt >= REFOCUS_REFETCH_MS) setRevision((n) => n + 1)
      hiddenAt = undefined
      if (latest && pollIntervalMs(latest.status, { visible: true, backedOff }) === null) return
      void read()
    }
    document.addEventListener('visibilitychange', onVisibility)
    reload.current = () => void read()
    void read()

    return () => {
      stopped = true
      controller.abort()
      clearTimeout(timer)
      unsubscribe?.()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [generationId, runs, runEvents, telemetry])

  const refetch = useCallback(() => reload.current(), [])
  return { run: state.run, error: state.error, refetch, revision }
}
