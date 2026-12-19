import type { ApiClient, RouteTemplate } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { NetworkError, parseProblemBody } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ArtefactContent } from '../../application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../application/ports/generationStream'
import type { DraftFrame, FactConflict, VerdictFrame } from '../../domain/entities/generation'
import { log } from '../telemetry/logs'
import { startSpan } from '../telemetry/traces'

const IDLE_TIMEOUT_MS = 45_000

/**
 * First-byte deadline per route. R-3 and A-6 have a 40 s stream deadline at R&G, above the SDK's 35 s default,
 * so a slow but legitimate draft would be cut off in the browser while R&G still works. R-2's deadline is 12 s,
 * below the default, so it takes the default. Local figures, not staging (R&G OQ-34): revisit then.
 */
export const FIRST_BYTE_MS: Record<'answer' | 'draft' | 'regenerate', number | undefined> = {
  answer: undefined,
  draft: 45_000,
  regenerate: 45_000,
}

const camel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
const snake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

function mapKeys(value: unknown, fn: (k: string) => string): unknown {
  if (Array.isArray(value)) return value.map((v) => mapKeys(v, fn))
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [fn(k), mapKeys(v, fn)]))
  }
  return value
}

/** snake_case wire keys to camelCase, deeply. Values are never touched. */
export const camelize = (value: unknown): unknown => mapKeys(value, camel)

/** camelCase request keys to the wire's snake_case, deeply. Values are never touched. */
export const snakeize = (value: unknown): unknown => mapKeys(value, snake)

const text = (v: unknown): string => {
  if (typeof v === 'string') return v
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    for (const k of ['requirement', 'description', 'name', 'title']) if (typeof o[k] === 'string') return o[k] as string
  }
  return ''
}

export function toDraft(data: unknown): DraftFrame {
  const f = camelize(data) as Partial<DraftFrame>
  return { delta: f.delta ?? '', citationRefs: f.citationRefs ?? [] }
}

function toConflict(raw: unknown): FactConflict | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const c = raw as Record<string, unknown>
  const choices = (Array.isArray(c.choices) ? c.choices : []).map((x) =>
    typeof x === 'string' ? x : ((x as { resolution?: string })?.resolution ?? ''),
  )
  return { ...(c as object), choices: choices.filter(Boolean) } as unknown as FactConflict
}

/** `citation_map` from the raw frame (its keys are marker ids, never camelized). Non-string values are dropped. */
function toCitationMap(data: unknown): Readonly<Record<string, string>> | undefined {
  const raw = data && typeof data === 'object' ? (data as Record<string, unknown>).citation_map : undefined
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const entries = Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === 'string')
  return Object.fromEntries(entries)
}

/** A wire number, or undefined for `null` or anything else. */
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)

export function toVerdict(data: unknown): VerdictFrame {
  const f = camelize(data) as Record<string, unknown> & Partial<VerdictFrame>
  const completeness = (f.completeness ?? {}) as { verdict?: string; missedItems?: unknown[] }
  return {
    ...f,
    versionNo: num(f.versionNo),
    sectionVersionNo: num(f.sectionVersionNo),
    citationMap: toCitationMap(data),
    citations: f.citations ?? [],
    groundedness: { supported: 0, unsupported: 0, miscited: 0, gaps: 0, tiersRun: [], ...f.groundedness },
    completeness: {
      verdict: (completeness.verdict ?? 'not_computed') as VerdictFrame['completeness']['verdict'],
      missedItems: (completeness.missedItems ?? []).map(text).filter(Boolean),
    },
    evidenceTier: f.evidenceTier ?? 'NOT_COMPUTED',
    eligibility: { clamped: false, ...f.eligibility },
    degradationMarkers: f.degradationMarkers ?? [],
    factConflict: toConflict(f.factConflict),
  } as VerdictFrame
}

/** The real adapter over ApiClient.stream(). Unknown event names are ignored (forward compatible). */
export function httpGenerationStream(api: ApiClient): GenerationStream {
  const open = async (
    kind: keyof typeof FIRST_BYTE_MS,
    path: RouteTemplate,
    params: Record<string, string> | undefined,
    body: unknown,
    key: string | undefined,
    signal: AbortSignal,
  ): Promise<AsyncIterable<StreamEvent>> => {
    // One span per stream, ended when it does: its duration is the generation's (first byte to verdict, error or drop).
    const span = startSpan('drafting.ai.stream', { kind })
    let stream: Awaited<ReturnType<ApiClient['stream']>>
    try {
      stream = await api.stream('POST', path, {
      ...(params ? { params } : {}),
      body: snakeize(body),
      ...(key ? { idempotencyKey: key } : {}),
      signal,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
      ...(FIRST_BYTE_MS[kind] ? { firstByteTimeoutMs: FIRST_BYTE_MS[kind] } : {}),
      })
    } catch (error) {
      span.recordError(error)
      span.end()
      throw error
    }
    return (async function* (): AsyncGenerator<StreamEvent> {
      try {
        yield* events(stream, signal)
      } catch (error) {
        span.recordError(error)
        throw error
      } finally {
        span.end()
      }
    })()
  }
  /** The stream's frames as events: a verdict or an error frame ends it; ending with neither is a drop. */
  const events = (stream: Awaited<ReturnType<ApiClient['stream']>>, signal: AbortSignal): AsyncIterable<StreamEvent> => {
    return (async function* (): AsyncGenerator<StreamEvent> {
      for await (const f of stream) {
        let parsed: unknown
        if (f.event === 'draft' || f.event === 'verdict') {
          try {
            parsed = JSON.parse(f.data)
          } catch {
            // Never log the frame: draft text and verdicts stay out of logs. The request id finds it server-side.
            log('warn', 'generation stream: malformed frame', { event: f.event, requestId: stream.requestId })
            throw new NetworkError(false, stream.requestId)
          }
        }
        if (f.event === 'draft') {
          yield { kind: 'draft', frame: toDraft(parsed) }
        } else if (f.event === 'verdict') {
          yield { kind: 'verdict', frame: toVerdict(parsed) }
          return
        } else if (f.event === 'error') {
          yield { kind: 'error', problem: await parseProblemBody(f.data, { requestId: stream.requestId }) }
          return
        }
      }
      // A caller's stop ends the iterator quietly; otherwise ending with neither verdict nor error is a drop.
      if (signal.aborted) return
      throw new NetworkError(false, stream.requestId)
    })()
  }
  return {
    answer: (b, o) => open('answer', '/v1/answers', undefined, b, o.idempotencyKey, o.signal),
    draft: (b, o) => open('draft', '/v1/sections/drafts', undefined, b, o.idempotencyKey, o.signal),
    regenerateSection: (id, ref, b, o) =>
      open('regenerate', '/v1/artefacts/:id/sections/:ref/regenerate', { id, ref }, b, undefined, o.signal),
    async resolveFactConflict(id, ref, b, o) {
      const res = await api.post<{ proceeds?: boolean; flagged_section_ids?: string[] }>(
        '/v1/artefacts/:id/sections/:ref/fact-conflict-resolution',
        { params: { id, ref }, body: snakeize(b), signal: o.signal },
      )
      return { proceeds: res.data.proceeds ?? false, flaggedSectionIds: res.data.flagged_section_ids ?? [] }
    },
  }
}

/** A-9 over ApiClient. The body is `{ content }` (or `{ text }`, or the text itself). */
export function httpArtefactContent(api: ApiClient): ArtefactContent {
  return {
    async read(artefactId, ref, versionNo, o) {
      const res = await api.get<unknown>('/v1/artefacts/:id/sections/:ref/versions/:version/content', {
        params: { id: artefactId, ref, version: versionNo },
        signal: o.signal,
      })
      const d = res.data
      if (typeof d === 'string') return d
      const r = (d ?? {}) as { content?: unknown; text?: unknown }
      return typeof r.content === 'string' ? r.content : typeof r.text === 'string' ? r.text : ''
    },
  }
}
