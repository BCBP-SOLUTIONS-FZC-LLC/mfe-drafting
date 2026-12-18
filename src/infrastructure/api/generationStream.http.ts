import type { ApiClient, RouteTemplate } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { NetworkError, parseProblemBody } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import type { ArtefactContent } from '../../application/ports/artefactContent'
import type { GenerationStream, StreamEvent } from '../../application/ports/generationStream'
import type { DraftFrame, FactConflict, VerdictFrame } from '../../domain/entities/generation'
import { APP_ID } from '../../shared/constants/app'

const IDLE_TIMEOUT_MS = 45_000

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

export function toVerdict(data: unknown): VerdictFrame {
  const f = camelize(data) as Record<string, unknown> & Partial<VerdictFrame>
  const completeness = (f.completeness ?? {}) as { verdict?: string; missedItems?: unknown[] }
  return {
    ...f,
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
    path: RouteTemplate,
    params: Record<string, string> | undefined,
    body: unknown,
    key: string | undefined,
    signal: AbortSignal,
  ): Promise<AsyncIterable<StreamEvent>> => {
    const stream = await api.stream('POST', path, {
      ...(params ? { params } : {}),
      body: snakeize(body),
      ...(key ? { idempotencyKey: key } : {}),
      signal,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
    })
    return (async function* (): AsyncGenerator<StreamEvent> {
      for await (const f of stream) {
        let parsed: unknown
        if (f.event === 'draft' || f.event === 'verdict') {
          try {
            parsed = JSON.parse(f.data)
          } catch {
            // Never log the frame: draft text and verdicts stay out of logs. The request id finds it server-side.
            getLogger({ mfe: APP_ID }).warn('generation stream: malformed frame', { event: f.event, requestId: stream.requestId })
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
    answer: (b, o) => open('/v1/answers', undefined, b, o.idempotencyKey, o.signal),
    draft: (b, o) => open('/v1/sections/drafts', undefined, b, o.idempotencyKey, o.signal),
    regenerateSection: (id, ref, b, o) =>
      open('/v1/artefacts/:id/sections/:ref/regenerate', { id, ref }, b, undefined, o.signal),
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
