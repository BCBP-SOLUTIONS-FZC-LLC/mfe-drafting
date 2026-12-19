import type { RunEvents } from '../../application/ports/runs'
import type { RunEvent } from '../../domain/entities/run'

/** No events: the default while the forwarder is off. Polling carries the screen. */
export const noRunEvents: RunEvents = { subscribe: () => () => undefined }

/** A scripted source for tests and standalone runs: `emit` delivers to every open subscription. */
export function scriptedRunEvents() {
  const open = new Set<{ onEvent: (e: RunEvent) => void; onResync: () => void }>()
  const source: RunEvents = {
    subscribe(_target, handlers) {
      open.add(handlers)
      return () => open.delete(handlers)
    },
  }
  return {
    source,
    emit: (e: RunEvent) => open.forEach((h) => h.onEvent(e)),
    resync: () => open.forEach((h) => h.onResync()),
    get subscribers() {
      return open.size
    },
  }
}

/** Picks the live source only when both flags are on (read at subscribe time, like the other switched ports). */
export function switchedRunEvents(live: () => RunEvents, enabled: () => boolean): RunEvents {
  return { subscribe: (target, handlers) => (enabled() ? live() : noRunEvents).subscribe(target, handlers) }
}
