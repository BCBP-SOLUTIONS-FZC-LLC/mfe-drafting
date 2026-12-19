// @vitest-environment node
// The local stack's mock R&G API (scripts/mock-rg-api.mjs) must speak the wire the real adapters read: every
// response here goes through the adapters' own mappers, so a drift in either shows up as a failure.
import { spawn, type ChildProcess } from 'node:child_process'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { toArtefactInfo, toSectionContent, toVersionDetail, toVersionSummary } from '../../../src/infrastructure/api/artefacts.http'
import { toDraft, toVerdict } from '../../../src/infrastructure/api/generationStream.http'
import { toRetrievalSet } from '../../../src/infrastructure/api/retrievalSets.http'
import { toHandle, toRun, toSignal } from '../../../src/infrastructure/api/runs.http'
import { toSearchResult } from '../../../src/infrastructure/api/search.http'

const PORT = 18999
const base = `http://127.0.0.1:${PORT}/api`
let server: ChildProcess

const get = async (p: string) => (await fetch(base + p)).json() as Promise<unknown>
const post = (p: string, body: unknown = {}, headers: Record<string, string> = {}) =>
  fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })

/** The `event:`/`data:` frames of an SSE body. */
const frames = (body: string) =>
  body.split('\n\n').filter((f) => f.includes('event:')).map((f) => ({ event: /event: (.+)/.exec(f)![1]!, data: JSON.parse(/data: (.+)/.exec(f)![1]!) as unknown }))

beforeAll(async () => {
  server = spawn(process.execPath, ['scripts/mock-rg-api.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' })
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base + '/healthz')).ok) return
    } catch {
      await new Promise((r) => setTimeout(r, 100))
    }
  }
  throw new Error('mock R&G API did not start')
})
afterAll(() => server?.kill())

describe('mock R&G API', () => {
  it('serves runs the run mapper accepts, one per status the fixtures know', async () => {
    const ids = ['gen-tech-1', 'gen-quota', 'gen-finished', 'gen-pending', 'gen-outline-building', 'gen-generating', 'gen-suspended-tenant', 'gen-failed', 'gen-cancelled', 'gen-scope-narrowed']
    const runs = await Promise.all(ids.map(async (id) => toRun(await get(`/v1/generations/${id}`))))
    expect(runs.map((r) => r.status)).toEqual(['awaiting_outline_approval', 'suspended', 'complete', 'pending', 'outline_building', 'generating', 'suspended', 'failed', 'cancelled', 'complete'])
    expect(runs[2]!.establishedFacts).toEqual({ access_method: 'crane', programme_length: '18 months' })
    expect((await fetch(base + '/v1/generations/nope')).status).toBe(404)
  })

  it('moves a run through the outline gate, and refuses a stale gate with 409', async () => {
    const stale = await post('/v1/generations/gen-tech-1/outline/approve', { outline_version: 9 })
    expect(stale.status).toBe(409)
    const approved = toSignal(await (await post('/v1/generations/gen-tech-1/outline/approve', { outline_version: 1 })).json())
    expect(approved).toMatchObject({ status: 'generating', outlineState: 'approved' })
    expect(toRun(await get('/v1/generations/gen-tech-1')).currentStage).toBe('stage1')
    expect(toSignal(await (await post('/v1/generations/gen-generating/cancel')).json()).status).toBe('cancelled')
    expect((await post('/v1/generations/gen-finished/cancel')).status).toBe(409)
    expect((await post('/v1/generations/gen-quota/resume')).status).toBe(200)
    expect(toHandle(await (await post('/v1/artefacts/art-1/regenerate', { base_version_id: 'av-2' })).json())).toMatchObject({ status: 'pending', clamped: false })
  })

  it('serves the artefact, its versions, sections and section text', async () => {
    expect(toArtefactInfo(await get('/v1/artefacts/art-1'))).toMatchObject({ id: 'art-1', tenderId: 'tender-1', tenderSectionRef: 'sec-method' })
    const versions = (await get('/v1/artefacts/art-1/versions?limit=1')) as { items: unknown[]; total: number }
    expect(versions.total).toBe(2)
    expect(versions.items.map(toVersionSummary).map((v) => v.versionNo)).toEqual([2])
    const d = toVersionDetail(await get('/v1/artefacts/art-1/versions/1'))
    expect(d.sections[0]!.citationMap).toEqual({ 'c-01': 'ch-1', 'c-02': 'ch-2' })
    expect(d.sections[0]!.groundedness?.claims[1]).toMatchObject({ outcome: 'miscited', correctedChunkIds: ['ch-7'] })
    expect(toSectionContent(await get('/v1/artefacts/art-1/sections/sec-method/versions/2/content'))).toMatchObject({ versionNo: 2, evidenceTier: 'SUPPORTED' })
    expect((await fetch(base + '/v1/artefacts/art-9')).status).toBe(404)
    expect((await fetch(base + '/v1/artefacts/art-1/versions/9')).status).toBe(404)
  })

  it('serves retrieval sets and search results the mappers accept', async () => {
    const ids = ['rs-1', 'rs-purged', 'rs-clamped', 'rs-empty']
    const sets = await Promise.all(ids.map(async (id) => toRetrievalSet(await get(`/v1/retrieval-sets/${id}`))))
    expect(sets[0]!.chunks.map((c) => c.chunkId)).toEqual(['ch-1', 'ch-2', 'ch-7'])
    expect(sets[1]!.purgedChunkIds).toEqual(['ch-1'])
    expect(sets[2]).toMatchObject({ clamped: true, verdict: { kind: 'insufficient', valuesProvisional: true } })
    expect(sets[3]!.chunks).toEqual([])
    const found = toSearchResult(await (await post('/v1/search', { query: 'access method' })).json(), 200)
    expect(found.chunks).toHaveLength(3)
    expect(toSearchResult(await (await post('/v1/search', { query: 'nothing here' })).json(), 200).verdict.kind).toBe('failed')
  })

  it('looks up users, and gives a stream ticket', async () => {
    const r = (await (await post('/v1/users%3Abatch', { ids: ['user-1', 'user-9'] })).json()) as { users: { id: string; display_name: string }[]; missing: string[] }
    expect(r.users).toEqual([{ id: 'user-1', display_name: 'Amina Rahman' }])
    expect(r.missing).toEqual(['user-9'])
    expect(await (await post('/v1/stream/tickets')).json()).toMatchObject({ expires_in: 60 })
  })

  it('streams drafts then a verdict, and drives the other cases from the prompt', async () => {
    const normal = frames(await (await post('/v1/sections/drafts', { user_prompt: 'write it' })).text())
    expect(normal.map((f) => f.event)).toEqual(['draft', 'draft', 'draft', 'draft', 'verdict'])
    expect(toDraft(normal[3]!.data).citationRefs).toEqual(['c-01'])
    const v = toVerdict(normal[4]!.data)
    expect(v).toMatchObject({ evidenceTier: 'PARTIAL', citationMap: { 'c-01': 'ch-1' }, sectionVersionNo: 1 })
    expect(v.citations.map((c) => c.outcome)).toEqual(['supported', 'miscited', 'unsupported'])

    const sup = frames(await (await post('/v1/answers', { question: 'is it supported?' })).text())
    expect(toVerdict(sup.at(-1)!.data).evidenceTier).toBe('SUPPORTED')
    expect(toVerdict(frames(await (await post('/v1/answers', { question: 'please refuse' })).text()).at(-1)!.data)).toMatchObject({ evidenceTier: 'INSUFFICIENT', refusal: { reason: 'insufficient_evidence' } })
    expect(toVerdict(frames(await (await post('/v1/artefacts/art-1/sections/sec-method/regenerate', { instruction: 'a conflict' })).text()).at(-1)!.data).factConflict?.choices).toEqual(['keep_established', 'update_fact', 'override_once'])
    const err = frames(await (await post('/v1/answers', { question: 'an error' })).text())
    expect(err.map((f) => f.event)).toEqual(['draft', 'draft', 'error'])
    expect(err[2]!.data).toMatchObject({ errorCode: 'INFERENCE_UNAVAILABLE', status: 503 })
  })

  it('refuses before the first byte for quota and missing input, and ends a dropped stream without a verdict', async () => {
    const quota = await post('/v1/answers', { question: 'quota' })
    expect(quota.status).toBe(429)
    expect(quota.headers.get('retry-after')).toBe('3600')
    expect(((await quota.json()) as { errorCode: string }).errorCode).toBe('QUOTA_EXHAUSTED')
    const missing = await post('/v1/sections/drafts', { user_prompt: 'missing' })
    expect(((await missing.json()) as { missing_roles: string[] }).missing_roles).toEqual(['project_manager'])
    // The socket is destroyed mid-body: reading it fails, or yields only the draft frames.
    const dropped = await post('/v1/answers', { question: 'drop' }).then((r) => r.text()).catch(() => 'reset')
    expect(dropped).not.toContain('event: verdict')
  })

  it('resolves a fact conflict and answers an unknown route with a problem', async () => {
    expect(await (await post('/v1/artefacts/art-1/sections/sec-method/fact-conflict-resolution', { conflict_id: 'fc-1', resolution: 'keep_established' })).json()).toEqual({ proceeds: true, flagged_section_ids: [] })
    const none = await fetch(base + '/v1/nothing')
    expect(none.status).toBe(404)
    expect(none.headers.get('content-type')).toContain('problem+json')
  })
})
