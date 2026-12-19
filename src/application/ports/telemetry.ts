import type { LogLevel } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import type { Span, Tracer } from '@bcbp-solutions-fzc-llc/frontend-sdk/tracing'

/** What application and presentation report. Infrastructure implements it with the platform SDK. */
export const SCREENS = ['info', 'sections', 'section', 'generation', 'approval', 'sources', 'run', 'versions', 'search'] as const
export type DraftingScreen = (typeof SCREENS)[number]
export type LoadTrigger = 'initial' | 'refresh'
export type LoadOutcome = 'success' | 'error'
export const ACTIONS = ['save', 'submit', 'review', 'regenerate', 'approve_outline', 'sign', 'insert'] as const
export type DraftingAction = (typeof ACTIONS)[number]
export const GENERATION_KINDS = ['answer', 'draft', 'regenerate'] as const
export const GENERATION_RESULTS = ['verified', 'refused', 'error', 'dropped', 'stopped', 'failed'] as const
export type GenerationKindLabel = (typeof GENERATION_KINDS)[number]
export type GenerationResultLabel = (typeof GENERATION_RESULTS)[number]
export type ActionOutcome = 'success' | 'failure' | 'error'

/** A span's attributes: bounded facts, never ids, text or tokens. */
export type SpanAttributes = NonNullable<Parameters<Tracer['startSpan']>[1]>

export interface DraftingTelemetry {
  /** A structured log record. Fields are bounded facts: never draft text, evidence, tokens or ids of people. */
  log(level: LogLevel, message: string, fields?: Record<string, unknown>): void
  /** Runs `fn` in a trace span ended when it settles; a thrown error is recorded on it and rethrown. */
  span<T>(name: string, fn: (span: Span) => T | Promise<T>, attrs?: SpanAttributes): Promise<T>
  screenLoadFinished(e: { screen: DraftingScreen; trigger: LoadTrigger; outcome: LoadOutcome; seconds: number }): void
  stepUpRequested(): void
  stepUpFinished(outcome: ActionOutcome): void
  actionFinished(action: DraftingAction, outcome: ActionOutcome): void
  generationFinished(kind: GenerationKindLabel, result: GenerationResultLabel): void
}
