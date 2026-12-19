import { ProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { describe, expect, it } from 'vitest'
import { runActionNotice } from '../../../src/presentation/features/runActions'

const problem = (errorCode: string, status = 409) => new ProblemError({ type: 'x', title: 'x', status, errorCode, extensions: {} })

describe('run action notices', () => {
  it('reads a withdrawn grant on any gate action as no access', () => {
    for (const op of ['cancel', 'resume', 'approve', 'revise'] as const) {
      expect(runActionNotice(problem('ARTEFACT_NOT_FOUND', 404), op)).toEqual({ messageKey: 'run.error.noAccess', reload: false })
    }
  })
  it('leaves a missing artefact on regenerate to the shared notice', () => {
    const e = problem('ARTEFACT_NOT_FOUND', 404)
    expect(runActionNotice(e, 'regenerate')).toEqual({ error: e, reload: false })
  })
  it('words a W-7 conflict and a stale outline, and reloads for both', () => {
    expect(runActionNotice(problem('WORKFLOW_STATE_CONFLICT'), 'resume')).toEqual({ messageKey: 'run.error.resumeConflict', reload: true })
    expect(runActionNotice(problem('WORKFLOW_STATE_CONFLICT'), 'approve').messageKey).toBe('run.error.outlineChanged')
    expect(runActionNotice(problem('WORKFLOW_STATE_CONFLICT'), 'revise').messageKey).toBe('run.error.outlineChanged')
  })
  it('hands a cancel conflict and any other failure to the shared notice', () => {
    const c = problem('WORKFLOW_STATE_CONFLICT')
    expect(runActionNotice(c, 'cancel')).toEqual({ error: c, reload: true })
    const p = problem('PLAN_NOT_RECOGNISED', 403)
    expect(runActionNotice(p, 'regenerate')).toEqual({ error: p, reload: false })
    const other = new Error('x')
    expect(runActionNotice(other, 'resume')).toEqual({ error: other, reload: false })
  })
})
