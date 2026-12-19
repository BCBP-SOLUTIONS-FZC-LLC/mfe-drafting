// Drafting's traces, through the SDK's /tracing only (never @opentelemetry directly). Before the shell starts
// tracing, or when telemetry is off or the trace is not sampled, every span is a no-op, so callers never check.
import { getTracer, withSpan } from '@bcbp-solutions-fzc-llc/frontend-sdk/tracing'
import type { Span } from '@bcbp-solutions-fzc-llc/frontend-sdk/tracing'
import type { SpanAttributes } from '../../application/ports/telemetry'

const SCOPE = 'drafting'

/** Runs `fn` in a span ended when it settles; a thrown error is recorded and rethrown. */
export function span<T>(name: string, fn: (s: Span) => T | Promise<T>, attrs?: SpanAttributes): Promise<T> {
  return withSpan(name, fn, attrs)
}

/** A span the caller ends (an AI stream outlives the call that opened it). */
export function startSpan(name: string, attrs?: SpanAttributes): Span {
  return getTracer(SCOPE).startSpan(name, attrs)
}
