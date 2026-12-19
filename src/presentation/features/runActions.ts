import { isProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'

export type RunOp = 'cancel' | 'resume' | 'approve' | 'revise' | 'regenerate'

/** What a failed run action shows: a sentence of its own, or the shared problem notice; `reload` re-reads W-2. */
export type RunActionNotice = { messageKey?: string; error?: unknown; reload: boolean }

/**
 * Matches on `errorCode` only. A 404 ARTEFACT_NOT_FOUND on a gate action means access was withdrawn (the run ended
 * `scope_revoked`); a stale outline (W-3, W-4) and a W-7 that finds the quota still used up have their own wording;
 * anything else reads through `describeProblem` in the problem notice.
 */
export function runActionNotice(err: unknown, op: RunOp): RunActionNotice {
  const code = isProblemError(err) ? err.errorCode : undefined
  if (code === 'ARTEFACT_NOT_FOUND' && op !== 'regenerate') return { messageKey: 'run.error.noAccess', reload: false }
  if (code === 'WORKFLOW_STATE_CONFLICT') {
    if (op === 'resume') return { messageKey: 'run.error.resumeConflict', reload: true }
    if (op === 'approve' || op === 'revise') return { messageKey: 'run.error.outlineChanged', reload: true }
    return { error: err, reload: true }
  }
  return { error: err, reload: false }
}
