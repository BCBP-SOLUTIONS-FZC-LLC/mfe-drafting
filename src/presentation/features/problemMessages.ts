// One place that turns an R&G problem into what the user reads (LLM spec §9.2, prompt "Errors"). It matches on
// `errorCode` only, never on title or detail (LLM-UX rules): a code this table does not know, and any internal
// code that leaks, reads as INTERNAL_ERROR.
import { isProblemError, NetworkError, TimeoutError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'

/** What the call was doing, for the codes whose wording depends on it. */
export type ProblemContext = {
  op?: 'search' | 'answer' | 'draft' | 'read'
  /** True on a tender's own page (COLLECTION_NOT_FOUND then means no access to the tender's documents). */
  onTender?: boolean
}

/** How the UI should act on a problem, beyond the sentence. */
export type ProblemAction =
  /** Show the quota notice with billing links and the reset date (QUOTA_EXHAUSTED). */
  | 'quota'
  /** Show the missing documents with links to upload (C4) and gaps (C12) (REQUIRED_INPUT_MISSING). */
  | 'missing-input'
  /** Offer "Try again" (a new intent, new idempotency key). */
  | 'retry'
  /** Offer "Reload" (the data moved on). */
  | 'reload'
  /** Show the upgrade prompt (PLAN_NOT_RECOGNISED). */
  | 'upgrade'
  /** The workspace or tender is read-only: disable generative controls. */
  | 'read-only'
  | 'none'

export type ProblemView = {
  /** i18n key under `problem.`; values go to the message. */
  key: string
  values: Record<string, string | number>
  action: ProblemAction
  /** Show a note that access changes can take a minute to apply. */
  accessNote?: boolean
  code?: string
  traceId?: string
  requestId?: string
  /** Seconds, from Retry-After, when R&G sent one. */
  retryAfterSeconds?: number
}

const KNOWN: Record<string, { action: ProblemAction }> = {
  GENERATION_NOT_PERMITTED: { action: 'none' },
  PLAN_NOT_RECOGNISED: { action: 'upgrade' },
  TENANT_NOT_ACTIVE: { action: 'read-only' },
  ARTEFACT_NOT_FOUND: { action: 'none' },
  RETRIEVAL_SET_NOT_FOUND: { action: 'none' },
  FACT_CONFLICT_NOT_FOUND: { action: 'reload' },
  PROFILE_VERSION_NOT_FOUND: { action: 'retry' },
  IDEMPOTENCY_KEY_CONFLICT: { action: 'none' },
  OPTIMISTIC_LOCK_CONFLICT: { action: 'reload' },
  WORKFLOW_STATE_CONFLICT: { action: 'reload' },
  TENDER_CLOSED: { action: 'read-only' },
  USER_INPUT_OVER_BUDGET: { action: 'none' },
  PACK_INVALID: { action: 'none' },
  CONTENT_CHECK_FAILED: { action: 'none' },
  REQUIRED_INPUT_MISSING: { action: 'missing-input' },
  QUOTA_EXHAUSTED: { action: 'quota' },
  ARTEFACT_STORE_UNWRITABLE: { action: 'retry' },
  ARTEFACT_STORE_BUSY: { action: 'retry' },
  ARTEFACT_CONTENT_UNAVAILABLE: { action: 'retry' },
  RETRIEVAL_FAILED: { action: 'retry' },
  SCOPE_STORE_UNAVAILABLE: { action: 'retry' },
  INFERENCE_UNAVAILABLE: { action: 'retry' },
  PACK_UNAVAILABLE: { action: 'retry' },
  // No instant retry: the region has no capacity right now.
  RESIDENCY_CAPACITY: { action: 'none' },
  WORKFLOW_ENGINE_UNAVAILABLE: { action: 'retry' },
  REQUEST_TIMEOUT: { action: 'retry' },
  INTERNAL_ERROR: { action: 'retry' },
}

const list = (v: unknown): string => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(', ') : '')

/**
 * The view of any failure a read, a stream start or an action can throw. `ProblemError` is read by code; a
 * `NetworkError` or `TimeoutError` (no response) is its own message; anything else is INTERNAL_ERROR.
 */
export function describeProblem(err: unknown, ctx: ProblemContext = {}): ProblemView {
  if (err instanceof NetworkError || err instanceof TimeoutError) {
    return { key: 'noResponse', values: {}, action: 'retry', requestId: err.requestId }
  }
  if (!isProblemError(err)) return { key: 'INTERNAL_ERROR', values: {}, action: 'retry' }

  const base = { code: err.errorCode, traceId: err.traceId, requestId: err.requestId, retryAfterSeconds: err.retryAfterSeconds }
  const code = err.errorCode
  if (code === 'GRANT_LEVEL_INSUFFICIENT') {
    return { ...base, key: ctx.op === 'search' ? 'GRANT_LEVEL_INSUFFICIENT.search' : 'GRANT_LEVEL_INSUFFICIENT.answer', values: {}, action: 'none' }
  }
  if (code === 'COLLECTION_NOT_FOUND') {
    return ctx.onTender
      ? { ...base, key: 'COLLECTION_NOT_FOUND.tender', values: {}, action: 'none', accessNote: true }
      : { ...base, key: 'NOT_FOUND', values: {}, action: 'none' }
  }
  if (code === 'GENERATION_NOT_PERMITTED') {
    return { ...base, key: 'GENERATION_NOT_PERMITTED', values: { detail: err.detail ?? '' }, action: 'none' }
  }
  if (code === 'REQUIRED_INPUT_MISSING') {
    const roles = list(err.extensions.missingRoles) || list(err.extensions.missing_roles)
    return { ...base, key: 'REQUIRED_INPUT_MISSING', values: { roles: roles || '—' }, action: 'missing-input' }
  }
  const known = code ? KNOWN[code] : undefined
  if (known && code) return { ...base, key: code, values: {}, action: known.action }
  // 404 elsewhere is "not found"; anything else, including internal-only codes, is an internal error.
  return err.status === 404 ? { ...base, key: 'NOT_FOUND', values: {}, action: 'none' } : { ...base, key: 'INTERNAL_ERROR', values: {}, action: 'retry' }
}

/** What "Copy details" puts on the clipboard: ids only, never the user's text (LLM-UX-13). */
export function problemDetailsText(v: ProblemView): string {
  return [v.code && `code: ${v.code}`, v.traceId && `trace: ${v.traceId}`, v.requestId && `request: ${v.requestId}`]
    .filter(Boolean)
    .join('\n')
}

/** The extensions R&G sends with REQUIRED_INPUT_MISSING (spec §9.2). */
export function missingInput(err: unknown): { missingRoles: string[]; unresolvedEntities: string[]; emptyCollections: string[] } {
  const ext = isProblemError(err) ? err.extensions : {}
  const take = (a: unknown, b: unknown) => {
    const v = Array.isArray(a) ? a : Array.isArray(b) ? b : []
    return v.filter((x): x is string => typeof x === 'string')
  }
  return {
    missingRoles: take(ext.missingRoles, ext.missing_roles),
    unresolvedEntities: take(ext.unresolvedEntities, ext.unresolved_entities),
    emptyCollections: take(ext.emptyCollections, ext.empty_collections),
  }
}
