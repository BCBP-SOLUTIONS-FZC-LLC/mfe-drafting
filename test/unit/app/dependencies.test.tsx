import { mockApi, mockSse } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createDependencies, defaultInfrastructure } from '../../../src/app/providers/dependencies'
import { DependenciesProvider } from '../../../src/presentation/dependencies'
import { useGenerationSession } from '../../../src/presentation/features/useGenerationSession'
import { startPlatform } from '../../fixtures/platform'

const body = { question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' } as const
const call = () => ({ idempotencyKey: 'k', signal: new AbortController().signal })

async function firstFrame(it: AsyncIterable<{ kind: string }>) {
  for await (const e of it) return e.kind
}

describe('composition root: AI streams', () => {
  it('uses the fixture while the drafting.ai.live flag is off', async () => {
    const infra = defaultInfrastructure()
    const events = await infra.generation.answer(body, call())
    expect(await firstFrame(events)).toBe('draft')
    expect(await infra.artefacts.read('a', 'r', 1, { signal: new AbortController().signal })).toContain('delivery model')
  })

  it('calls R&G through the SDK client, snake_case, once the flag is on', async () => {
    startPlatform({ flags: { 'drafting.ai.live': true } })
    let seen: unknown
    mockApi({
      'POST /v1/answers': (req) => {
        void req.clone().json().then((b) => { seen = b })
        return mockSse([{ event: 'verdict', data: JSON.stringify({ artefact_id: 'a', generation_id: 'g', evidence_tier: 'SUPPORTED' }) }])
      },
      'GET /v1/artefacts/:id/sections/:ref/versions/:version/content': () => Response.json({ content: 'From R&G' }),
    })
    const infra = defaultInfrastructure()
    expect(await firstFrame(await infra.generation.answer(body, call()))).toBe('verdict')
    await waitFor(() => expect(seen).toEqual({ question: 'q', scope: { collection_types: ['tenant'] }, requested_mode: 'assistance' }))
    expect(await infra.artefacts.read('a', 'r', 1, { signal: new AbortController().signal })).toBe('From R&G')
  })

  it('wires every use case and the telemetry into the injected dependencies', () => {
    const deps = createDependencies()
    expect(Object.keys(deps.useCases)).toContain('saveSection')
    expect(deps.generation).toBeDefined()
    expect(deps.artefacts).toBeDefined()
  })
})

describe('useGenerationSession', () => {
  it('reports each finished stream to the telemetry port and aborts on unmount', async () => {
    const generationFinished = vi.fn()
    const deps = createDependencies({ telemetry: { ...createDependencies().telemetry, generationFinished } })
    const wrapper = ({ children }: { children: ReactNode }) => <DependenciesProvider value={deps}>{children}</DependenciesProvider>
    const { result, unmount } = renderHook(() => useGenerationSession(), { wrapper })
    await result.current.session.start({ kind: 'answer', body })
    await waitFor(() => expect(result.current.state.status).toBe('verified'))
    expect(generationFinished).toHaveBeenCalledWith('answer', 'verified')
    unmount()
    expect(result.current.session.getState().status).toBe('idle')
  })
})

describe('composition root: artefact reads', () => {
  const o = () => ({ signal: new AbortController().signal })

  it('reads the fixture while the flag is off', async () => {
    startPlatform()
    const { stored } = createDependencies()
    expect((await stored.get('art-1', o())).id).toBe('art-1')
    expect((await stored.readSection('art-1', 'sec-method', 2)).content).toContain('[c-01]')
  })

  it('reads R&G through the SDK client once the flag is on', async () => {
    startPlatform({ flags: { 'drafting.ai.live': true } })
    const seen: string[] = []
    const reply = (b: unknown) => (r: Request) => {
      seen.push(new URL(r.url).pathname)
      return Response.json(b)
    }
    const ver = { id: 'av-1', version_no: 1, evidence_tier: 'SUPPORTED', completeness: 'complete' }
    mockApi({
      'GET /v1/artefacts/:id': reply({ id: 'a1' }),
      'GET /v1/artefacts/:id/versions': reply({ items: [ver] }),
      'GET /v1/artefacts/:id/versions/:version': reply({ ...ver, sections: [] }),
      'GET /v1/artefacts/:id/sections': reply({ items: [] }),
      'GET /v1/artefacts/:id/sections/:ref/versions/:version/content': reply({ content: 'T', version_no: 1 }),
    })
    const { stored } = createDependencies()
    await stored.get('a1', o())
    await stored.listVersions('a1', o())
    await stored.getVersion('a1', 1)
    await stored.listSections('a1', o())
    await stored.readSection('a1', 'r', 1)
    expect(seen).toHaveLength(5)
    expect(seen.every((p) => p.startsWith('/api/v1/artefacts/a1'))).toBe(true)
  })
})

