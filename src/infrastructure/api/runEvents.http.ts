import { openEventStream, type ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import type { RunEvents } from '../../application/ports/runs'
import { RUN_EVENT_TYPES, type RunEvent, type RunEventType } from '../../domain/entities/run'
import { APP_ID } from '../../shared/constants/app'

/**
 * The gateway names a frame `<service>.<type>` (swagger: `workflow.WorkflowTaskCreated`); the envelope's `source` is
 * `llm-retrieval-generation`.
 * ASSUMED (LLM-FE-Q14): the service prefix for R&G's events is `llm`, so the frames are `llm.GenerationProgressed` and so on.
 * The forwarder that routes R&G's events to the gateway is OFF today, and the prefix is not confirmed by Platform.
 */
export const EVENT_PREFIX = 'llm.'

/** EventSource has no wildcard: every type is listed. */
export const RUN_EVENT_NAMES: readonly string[] = RUN_EVENT_TYPES.map((t) => `${EVENT_PREFIX}${t}`)

const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/**
 * A gateway frame's `data` is the platform envelope; the event's payload is its `data` object. A frame that is not
 * an envelope with an object payload (or that this build does not list) is no event.
 */
export function toRunEvent(frameType: string, frameData: string): RunEvent | undefined {
  const type = RUN_EVENT_TYPES.find((t) => `${EVENT_PREFIX}${t}` === frameType) as RunEventType | undefined
  if (!type) return undefined
  let envelope: unknown
  try {
    envelope = JSON.parse(frameData)
  } catch {
    return undefined
  }
  const payload = (envelope as { data?: unknown } | null)?.data
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined
  const p = payload as Record<string, unknown>
  return {
    type,
    generationId: str(p.generation_id),
    artefactId: str(p.artefact_id),
    progressSeq: typeof p.progress_seq === 'number' ? p.progress_seq : undefined,
    artefactVersionId: str(p.artefact_version_id),
  }
}

/** The Workflow Stream Gateway over the SDK's `openEventStream`: a ticket (POST /api/v1/stream/tickets), then SSE. */
export function httpRunEvents(api: ApiClient): RunEvents {
  return {
    subscribe(target, handlers) {
      const abort = new AbortController()
      try {
        openEventStream({
          url: '/api/v1/stream',
          mintTicket: async () => {
            const res = await api.post<{ ticket: string; expires_in: number }>('/v1/stream/tickets', { signal: abort.signal })
            return { ticket: res.data.ticket, expiresInSeconds: res.data.expires_in }
          },
          events: RUN_EVENT_NAMES,
          onMessage: (m) => {
            const e = toRunEvent(m.type, m.data)
            if (e) handlers.onEvent(e)
          },
          onResync: handlers.onResync,
          onError: (_e, willRetry) => getLogger({ mfe: APP_ID }).warn('run events: stream error', { willRetry, generationId: target.generationId }),
          signal: abort.signal,
        })
      } catch (err) {
        // No EventSource here: events are an enhancement and polling carries the screen.
        getLogger({ mfe: APP_ID }).warn('run events: not available', { error: err })
      }
      return () => abort.abort()
    },
  }
}
