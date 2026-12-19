import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import {  mockProblem } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { mockApiAsync } from '../../fixtures/api'
import { describe, expect, it, vi } from 'vitest'
import type { Users } from '../../../src/application/ports/users'
import { UserNames } from '../../../src/application/use-cases/userNames'
import { httpUsers } from '../../../src/infrastructure/api/users.http'
import { fixtureUsers } from '../../../src/infrastructure/fixtures/users'
import { startPlatform } from '../../fixtures/platform'

const signal = new AbortController().signal

describe('UserNames', () => {
  it('asks once for each id, keeps names, and remembers who is missing', async () => {
    const port = fixtureUsers()
    const batch = vi.spyOn(port, 'batch')
    const names = new UserNames(port)
    expect(names.nameOf('user-1')).toBeUndefined()
    expect(await names.load(['user-1', undefined, 'user-1', 'ghost'], signal)).toBe(true)
    expect(names.nameOf('user-1')).toBe('Amina Rahman')
    expect(names.nameOf('ghost')).toBeUndefined()
    expect(names.nameOf(undefined)).toBeUndefined()
    expect(await names.load(['user-1', 'ghost'], signal)).toBe(false)
    expect(batch).toHaveBeenCalledTimes(1)
  })

  it('splits more than 200 ids into batches', async () => {
    const seen: number[] = []
    const port: Users = { batch: (ids) => { seen.push(ids.length); return Promise.resolve({ users: {}, missing: [] }) } }
    await new UserNames(port).load(Array.from({ length: 450 }, (_, i) => `u${i}`), signal)
    expect(seen).toEqual([200, 200, 50])
  })

  it('treats a failed batch as no names now, and asks again next time', async () => {
    let fail = true
    const port: Users = { batch: (ids) => (fail ? Promise.reject(new Error('429')) : Promise.resolve({ users: { [ids[0]]: 'Late' }, missing: [] })) }
    const names = new UserNames(port)
    expect(await names.load(['u1'], signal)).toBe(false)
    expect(names.nameOf('u1')).toBeUndefined()
    fail = false
    expect(await names.load(['u1'], signal)).toBe(true)
    expect(names.nameOf('u1')).toBe('Late')
  })

  it('does not ask twice for an id already being asked for', async () => {
    let release = () => undefined as void
    const port: Users = { batch: vi.fn(() => new Promise((r) => { release = () => r({ users: { u1: 'A' }, missing: [] }) })) as unknown as Users['batch'] }
    const names = new UserNames(port)
    const first = names.load(['u1'], signal)
    await names.load(['u1'], signal)
    release()
    await first
    expect(port.batch).toHaveBeenCalledTimes(1)
  })
})

describe('IAM users:batch over the SDK client', () => {
  it('posts the ids and reads display_name, else username, leaving out profiles with neither', async () => {
    startPlatform()
    let seen: { path: string; body: unknown } | undefined
    mockApiAsync({
      'POST /v1/users%3Abatch': async (r) => {
        seen = { path: new URL(r.url).pathname, body: await r.clone().json() }
        return Response.json({ users: [{ id: 'a', display_name: 'Alice' }, { id: 'b', username: 'bob' }, { id: 'c' }, { display_name: 'x' }], missing: ['d'] })
      },
    })
    const res = await httpUsers(createApiClient({ mfe: 'drafting' })).batch(['a', 'b', 'c', 'd'], { signal })
    expect(res).toEqual({ users: { a: 'Alice', b: 'bob' }, missing: ['d'] })
    expect(seen).toEqual({ path: '/api/v1/users%3Abatch', body: { ids: ['a', 'b', 'c', 'd'] } })
  })

  it('tolerates an empty body, and rejects with the problem on 429', async () => {
    startPlatform()
    mockApiAsync({ 'POST /v1/users%3Abatch': () => Response.json({}) })
    expect(await httpUsers(createApiClient({ mfe: 'drafting' })).batch(['a'], { signal })).toEqual({ users: {}, missing: [] })
    mockApiAsync({ 'POST /v1/users%3Abatch': () => mockProblem({ status: 429, title: 'Slow down', errorCode: 'RATE_LIMITED' } as never) })
    await expect(httpUsers(createApiClient({ mfe: 'drafting' })).batch(['a'], { signal })).rejects.toMatchObject({ status: 429 })
  })
})
