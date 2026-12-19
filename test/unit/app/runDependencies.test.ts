import { mockApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultInfrastructure } from '../../../src/app/providers/dependencies'
import { startPlatform } from '../../fixtures/platform'

const o = () => ({ signal: new AbortController().signal })
const signal = { generation_id: 'g-1', artefact_id: 'a-1', status: 'generating', outline_state: 'approved', outline_version: 1 }

class FakeEventSource {
  static opened: string[] = []
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(url: string) {
    FakeEventSource.opened.push(url)
  }
  addEventListener() {}
  close() {}
}

describe('composition root: the run ports', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    FakeEventSource.opened = []
  })

  it('runs on the fixture while drafting.ai.live is off, one instance for the whole composition', async () => {
    startPlatform()
    const infra = defaultInfrastructure()
    expect((await infra.runs.get('gen-quota', o())).status).toBe('suspended')
    await infra.runs.resume('gen-quota', o())
    expect((await infra.runs.get('gen-quota', o())).status).toBe('generating')
    expect((await infra.runs.cancel('gen-generating', undefined, o())).status).toBe('cancelled')
    expect((await infra.runs.approveOutline('gen-tech-1', 1, o())).status).toBe('generating')
    expect((await infra.runs.reviseOutline('gen-outline-revising', 1, [], o()).catch((e: unknown) => e)) as unknown).toMatchObject({ status: 409 })
    expect((await infra.runs.regenerateDocument('art-1', { baseVersionId: 'av-3' }, o())).generationId).toBe('gen-regen-1')
    expect((await infra.outlineCatalogue.read('tender-1', o())).skeleton.length).toBeGreaterThan(0)
  })

  it('calls R&G through the SDK client for every run route once the flag is on', async () => {
    startPlatform({ flags: { 'drafting.ai.live': true } })
    const seen: string[] = []
    const reply = (status: number, body: unknown) => (r: Request) => {
      seen.push(`${r.method} ${new URL(r.url).pathname}`)
      return Response.json(body, { status })
    }
    mockApi({
      'GET /v1/generations/:id': reply(200, { generation_id: 'g-1', artefact_id: 'a-1', status: 'pending' }),
      'POST /v1/generations/:id/cancel': reply(202, signal),
      'POST /v1/generations/:id/resume': reply(202, signal),
      'POST /v1/generations/:id/outline/approve': reply(202, signal),
      'POST /v1/generations/:id/outline': reply(202, signal),
      'POST /v1/artefacts/:id/regenerate': reply(202, { generation_id: 'g-2', artefact_id: 'a-1', status: 'pending' }),
    })
    const infra = defaultInfrastructure()
    await infra.runs.get('g-1', o())
    await infra.runs.cancel('g-1', 'r', o())
    await infra.runs.resume('g-1', o())
    await infra.runs.approveOutline('g-1', 1, o())
    await infra.runs.reviseOutline('g-1', 1, [{ ref: 'a', type: 'b' }], o())
    await infra.runs.regenerateDocument('a-1', { baseVersionId: 'v' }, o())
    expect(seen).toEqual([
      'GET /api/v1/generations/g-1',
      'POST /api/v1/generations/g-1/cancel',
      'POST /api/v1/generations/g-1/resume',
      'POST /api/v1/generations/g-1/outline/approve',
      'POST /api/v1/generations/g-1/outline',
      'POST /api/v1/artefacts/a-1/regenerate',
    ])
  })

  it('opens the gateway only when both drafting.ai.live and drafting.run.events are on', async () => {
    vi.stubGlobal('EventSource', FakeEventSource)
    const target = { generationId: 'g', artefactId: 'a' }
    const handlers = { onEvent: () => undefined, onResync: () => undefined }
    mockApi({ 'POST /v1/stream/tickets': () => Response.json({ ticket: 't', expires_in: 60 }, { status: 201 }) })

    startPlatform({ flags: { 'drafting.run.events': true } })
    defaultInfrastructure().runEvents.subscribe(target, handlers)()
    startPlatform({ flags: { 'drafting.ai.live': true } })
    defaultInfrastructure().runEvents.subscribe(target, handlers)()
    await new Promise((r) => setTimeout(r, 20))
    expect(FakeEventSource.opened).toEqual([])

    startPlatform({ flags: { 'drafting.ai.live': true, 'drafting.run.events': true } })
    mockApi({ 'POST /v1/stream/tickets': () => Response.json({ ticket: 't', expires_in: 60 }, { status: 201 }) })
    const stop = defaultInfrastructure().runEvents.subscribe(target, handlers)
    await vi.waitFor(() => expect(FakeEventSource.opened).toEqual(['/api/v1/stream?ticket=t']))
    stop()
  })
})
