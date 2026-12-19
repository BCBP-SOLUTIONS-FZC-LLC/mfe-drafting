import { NetworkError, ProblemError, TimeoutError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it } from 'vitest'
import { describeProblem, missingInput, problemDetailsText } from '../../../src/presentation/features/problemMessages'

const p = (status: number, errorCode?: string, extra: Record<string, unknown> = {}, opts: { retryAfterSeconds?: number } = {}) =>
  new ProblemError({ type: 'x', title: 'T', status, errorCode, traceId: 'tr-1', extensions: {}, ...extra }, { requestId: 'rq-1', ...opts })

describe('describeProblem', () => {
  it('words GRANT_LEVEL_INSUFFICIENT by what the call was doing', () => {
    expect(describeProblem(p(403, 'GRANT_LEVEL_INSUFFICIENT'), { op: 'search' }).key).toBe('GRANT_LEVEL_INSUFFICIENT.search')
    expect(describeProblem(p(403, 'GRANT_LEVEL_INSUFFICIENT'), { op: 'draft' }).key).toBe('GRANT_LEVEL_INSUFFICIENT.answer')
  })

  it('words COLLECTION_NOT_FOUND by where the user is', () => {
    expect(describeProblem(p(404, 'COLLECTION_NOT_FOUND'), { onTender: true })).toMatchObject({ key: 'COLLECTION_NOT_FOUND.tender', accessNote: true })
    expect(describeProblem(p(404, 'COLLECTION_NOT_FOUND')).key).toBe('NOT_FOUND')
  })

  it('passes the detail of GENERATION_NOT_PERMITTED and the roles of REQUIRED_INPUT_MISSING', () => {
    expect(describeProblem(p(403, 'GENERATION_NOT_PERMITTED', { detail: 'Not for tenders of this type' }))).toMatchObject({ key: 'GENERATION_NOT_PERMITTED', values: { detail: 'Not for tenders of this type' } })
    expect(describeProblem(p(403, 'GENERATION_NOT_PERMITTED')).values).toEqual({ detail: '' })
    const missing = p(422, 'REQUIRED_INPUT_MISSING', { extensions: { missingRoles: ['pm', 7], emptyCollections: ['past'] } })
    expect(describeProblem(missing)).toMatchObject({ key: 'REQUIRED_INPUT_MISSING', values: { roles: 'pm' }, action: 'missing-input' })
    expect(describeProblem(p(422, 'REQUIRED_INPUT_MISSING', { extensions: { missing_roles: ['a', 'b'] } })).values).toEqual({ roles: 'a, b' })
    expect(describeProblem(p(422, 'REQUIRED_INPUT_MISSING')).values).toEqual({ roles: '—' })
    expect(missingInput(missing)).toEqual({ missingRoles: ['pm'], unresolvedEntities: [], emptyCollections: ['past'] })
    expect(missingInput(p(422, 'REQUIRED_INPUT_MISSING', { extensions: { missing_roles: ['x'], unresolved_entities: ['e'], empty_collections: ['c'] } }))).toEqual({ missingRoles: ['x'], unresolvedEntities: ['e'], emptyCollections: ['c'] })
    expect(missingInput(new Error('x'))).toEqual({ missingRoles: [], unresolvedEntities: [], emptyCollections: [] })
  })

  it('maps the actions: quota, upgrade, reload, read-only, retry', () => {
    expect(describeProblem(p(429, 'QUOTA_EXHAUSTED', {}, { retryAfterSeconds: 60 }))).toMatchObject({ action: 'quota', retryAfterSeconds: 60 })
    expect(describeProblem(p(403, 'PLAN_NOT_RECOGNISED')).action).toBe('upgrade')
    expect(describeProblem(p(409, 'OPTIMISTIC_LOCK_CONFLICT')).action).toBe('reload')
    expect(describeProblem(p(409, 'WORKFLOW_STATE_CONFLICT')).action).toBe('reload')
    expect(describeProblem(p(409, 'TENDER_CLOSED')).action).toBe('read-only')
    expect(describeProblem(p(403, 'TENANT_NOT_ACTIVE')).action).toBe('read-only')
    expect(describeProblem(p(503, 'INFERENCE_UNAVAILABLE')).action).toBe('retry')
    expect(describeProblem(p(503, 'RESIDENCY_CAPACITY')).action).toBe('none')
    expect(describeProblem(p(504, 'REQUEST_TIMEOUT')).key).toBe('REQUEST_TIMEOUT')
  })

  it('reads an unknown or internal-only code as INTERNAL_ERROR, and a bare 404 as not found', () => {
    expect(describeProblem(p(500, 'SOME_INTERNAL_CODE')).key).toBe('INTERNAL_ERROR')
    expect(describeProblem(p(500)).key).toBe('INTERNAL_ERROR')
    expect(describeProblem(p(404, 'SOMETHING_ELSE')).key).toBe('NOT_FOUND')
    expect(describeProblem(new Error('boom')).key).toBe('INTERNAL_ERROR')
  })

  it('reads a failure without a response as its own message', () => {
    expect(describeProblem(new NetworkError(true, 'rq-9'))).toMatchObject({ key: 'noResponse', requestId: 'rq-9', action: 'retry' })
    expect(describeProblem(new TimeoutError(45000, 'rq-8')).key).toBe('noResponse')
  })

  it('copies ids only: code, trace and request, never the user text', () => {
    const view = describeProblem(p(503, 'INFERENCE_UNAVAILABLE'))
    expect(problemDetailsText(view)).toBe('code: INFERENCE_UNAVAILABLE\ntrace: tr-1\nrequest: rq-1')
    expect(problemDetailsText({ key: 'x', values: {}, action: 'none' })).toBe('')
  })
})
