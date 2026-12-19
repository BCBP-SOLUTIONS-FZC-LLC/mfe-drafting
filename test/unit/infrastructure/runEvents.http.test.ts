import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import { mockApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RUN_EVENT_TYPES, type RunEvent } from '../../../src/domain/entities/run'
import { EVENT_PREFIX, httpRunEvents, RUN_EVENT_NAMES, toRunEvent } from '../../../src/infrastructure/api/runEvents.http'
import { noRunEvents, scriptedRunEvents, switchedRunEvents } from '../../../src/infrastructure/fixtures/runEvents'
import { startPlatform } from '../../fixtures/platform'
import { problemResponse } from '../../fixtures/problems'

const frame = (data: unknown) => JSON.stringify({ id: 'e-1', type: 'X', source: 'llm-retrieval-generation', time: 't', data })

describe('gateway frames', () => {
  it('lists every llm.* type explicitly (EventSource has no wildcard)', () => {
    expect(RUN_EVENT_TYPES).toHaveLength(11)
    expect(RUN_EVENT_NAMES).toEqual(RUN_EVENT_TYPES.map((t) => `${EVENT_PREFIX}${t}`))
    for (const n of ['llm.GenerationStarted', 'llm.GenerationProgressed', 'llm.OutlineReady', 'llm.SectionCompleted', 'llm.GenerationGapReported', 'llm.GenerationSuspended', 'llm.GenerationCompleted', 'llm.GenerationFailed', 'llm.GenerationCancelled', 'llm.ArtefactRegenerated', 'llm.ExtractionCompleted']) {
      expect(RUN_EVENT_NAMES).toContain(n)
    }
  })

  it('reads the ids from the envelope payload (`data`)', () => {
    expect(toRunEvent('llm.GenerationProgressed', frame({ generation_id: 'g', artefact_id: 'a', progress_seq: 7 }))).toEqual({
      type: 'GenerationProgressed', generationId: 'g', artefactId: 'a', progressSeq: 7, artefactVersionId: undefined,
    })
    expect(toRunEvent('llm.ArtefactRegenerated', frame({ artefact_id: 'a', artefact_version_id: 'v' }))).toMatchObject({ type: 'ArtefactRegenerated', artefactId: 'a', artefactVersionId: 'v', generationId: undefined })
  })

  it('ignores a type it does not list, a body that is not JSON and a payload that is not an object', () => {
    expect(toRunEvent('workflow.WorkflowTaskCreated', frame({}))).toBeUndefined()
    expect(toRunEvent('llm.OutlineReady', 'not json')).toBeUndefined()
    expect(toRunEvent('llm.OutlineReady', 'null')).toBeUndefined()
    expect(toRunEvent('llm.OutlineReady', frame('R2x1ZWQ='))).toBeUndefined()
    expect(toRunEvent('llm.OutlineReady', frame([1]))).toBeUndefined()
    expect(toRunEvent('llm.OutlineReady', frame({ progress_seq: 'x' }))).toMatchObject({ progressSeq: undefined })
  })
})

class FakeEventSource {
  static instances: FakeEventSource[] = []
  url: string
  closed = false
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  listeners = new Map<string, (e: unknown) => void>()
  constructor(url: string) {
    this.url = url
    FakeEventSource.instances.push(this)
  }
  addEventListener(name: string, fn: (e: unknown) => void) {
    this.listeners.set(name, fn)
  }
  close() {
    this.closed = true
  }
  emit(name: string, data: string, lastEventId = '') {
    this.listeners.get(name)?.({ data, lastEventId })
  }
}

describe('the gateway adapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    FakeEventSource.instances = []
  })
  const target = { generationId: 'g-1', artefactId: 'a-1' }

  it('mints a ticket, opens the stream with it and delivers the run events', async () => {
    startPlatform()
    vi.stubGlobal('EventSource', FakeEventSource)
    const minted: string[] = []
    mockApi({
      'POST /v1/stream/tickets': (r) => {
        minted.push(`${r.method} ${new URL(r.url).pathname}`)
        return Response.json({ ticket: 'tk-1', expires_in: 60 }, { status: 201 })
      },
    })
    const events: RunEvent[] = []
    let resyncs = 0
    const stop = httpRunEvents(createApiClient({ mfe: 'drafting' })).subscribe(target, { onEvent: (e) => events.push(e), onResync: () => resyncs++ })
    await vi.waitFor(() => expect(FakeEventSource.instances).toHaveLength(1))
    const es = FakeEventSource.instances[0]!
    expect(minted).toEqual(['POST /api/v1/stream/tickets'])
    expect(es.url).toBe('/api/v1/stream?ticket=tk-1')
    for (const n of RUN_EVENT_NAMES) expect(es.listeners.has(n)).toBe(true)
    expect(es.listeners.has('resync-required')).toBe(true)

    es.emit('llm.OutlineReady', frame({ artefact_id: 'a-1' }), '5-0')
    es.emit('llm.OutlineReady', 'garbage')
    es.emit('resync-required', '')
    expect(events).toEqual([expect.objectContaining({ type: 'OutlineReady', artefactId: 'a-1' })])
    expect(resyncs).toBe(1)

    stop()
    expect(es.closed).toBe(true)
  })

  it('ends the stream when the gateway refuses the ticket (401), and keeps polling alone', async () => {
    startPlatform()
    vi.stubGlobal('EventSource', FakeEventSource)
    let calls = 0
    mockApi({
      'POST /v1/stream/tickets': () => {
        calls += 1
        return problemResponse(401, 'UNAUTHORIZED')
      },
    })
    const stop = httpRunEvents(createApiClient({ mfe: 'drafting' })).subscribe(target, { onEvent: () => undefined, onResync: () => undefined })
    await vi.waitFor(() => expect(calls).toBeGreaterThan(0))
    expect(FakeEventSource.instances).toHaveLength(0)
    stop()
  })

  it('carries on without events where there is no EventSource', () => {
    startPlatform()
    vi.stubGlobal('EventSource', undefined)
    const stop = httpRunEvents(createApiClient({ mfe: 'drafting' })).subscribe(target, { onEvent: () => undefined, onResync: () => undefined })
    expect(() => stop()).not.toThrow()
  })
})

describe('the fixture sources', () => {
  it('delivers nothing from the no-op source', () => {
    const stop = noRunEvents.subscribe(target0, { onEvent: () => undefined, onResync: () => undefined })
    expect(() => stop()).not.toThrow()
  })

  it('scripts events and resyncs to open subscriptions, and stops after unsubscribe', () => {
    const s = scriptedRunEvents()
    const seen: string[] = []
    const stop = s.source.subscribe(target0, { onEvent: (e) => seen.push(e.type), onResync: () => seen.push('resync') })
    expect(s.subscribers).toBe(1)
    s.emit({ type: 'SectionCompleted' })
    s.resync()
    stop()
    s.emit({ type: 'OutlineReady' })
    expect(seen).toEqual(['SectionCompleted', 'resync'])
    expect(s.subscribers).toBe(0)
  })

  it('opens the live source only while the flags allow, read at subscribe time', () => {
    const live = scriptedRunEvents()
    let on = false
    const source = switchedRunEvents(() => live.source, () => on)
    source.subscribe(target0, { onEvent: () => undefined, onResync: () => undefined })
    expect(live.subscribers).toBe(0)
    on = true
    source.subscribe(target0, { onEvent: () => undefined, onResync: () => undefined })
    expect(live.subscribers).toBe(1)
  })
})

const target0 = { generationId: 'g', artefactId: 'a' }
