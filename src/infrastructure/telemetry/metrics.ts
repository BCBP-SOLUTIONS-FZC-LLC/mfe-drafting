// Drafting's metrics, per the Enterprise Platform Observability Standard, through the SDK's
// /metrics (never a meter of our own). All three are Tier 3, service-specific: no platform_* or
// portal_* (domain) metric in the registry describes a drafting screen load or step-up prompt,
// and services must not invent shared ones. The SDK names the scope: inside web-shell the domain is
// this remote's manifest ownerDomain ('portal') and the service is its name ('drafting'), so the
// prefix is portal_drafting_. It injects domain, service and environment on every point, checks
// suffixes, prohibited labels and the label cap, and the shell exports (consent-gated, OTLP).
//
// Every label has a closed value set here, enforced by the type of recordMetric's labels at compile
// time. At run time the SDK validates each point itself (declared labels, registry vocabularies such
// as outcome, non-negative values, the per-label value cap) and drops what fails: this module does
// not repeat those checks. test/unit/metrics/metrics.test.tsx checks these definitions against the
// SDK's rules and docs/observability/metrics.md, so the inventory cannot drift from the code.
import { getServiceMeter, type Counter, type Histogram } from '@bcbp-solutions-fzc-llc/frontend-sdk/metrics'
import { getLogger } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { log } from './logs'
import { span } from './traces'
import { ACTIONS, GENERATION_KINDS, GENERATION_RESULTS, SCREENS, type ActionOutcome, type DraftingAction, type DraftingScreen, type DraftingTelemetry, type GenerationKindLabel, type GenerationResultLabel, type LoadOutcome, type LoadTrigger } from '../../application/ports/telemetry'
import { APP_ID } from '../../shared/constants/app'

export const METRIC_PREFIX = 'portal_drafting_'

export { ACTIONS, GENERATION_KINDS, GENERATION_RESULTS, SCREENS }
export type { ActionOutcome, DraftingAction, DraftingScreen, LoadOutcome, LoadTrigger }

type Definition = {
  readonly name: string
  readonly type: 'counter' | 'histogram'
  readonly help: string
  /** Label name → its closed set of values (bounded cardinality). */
  readonly labels: Readonly<Record<string, readonly string[]>>
}

export const METRICS = {
  screenLoads: {
    name: 'portal_drafting_screen_loads_total',
    type: 'counter',
    help: 'Drafting screen loads that finished, by screen, what started them and outcome (success, or error for an API, network or timeout fault). Loads superseded by a newer one are not counted.',
    labels: { screen: SCREENS, trigger: ['initial', 'refresh'] as const, outcome: ['success', 'error'] as const },
  },
  screenLoadDuration: {
    name: 'portal_drafting_screen_load_duration_seconds',
    type: 'histogram',
    help: 'Time from starting a drafting screen load to its result, by screen and outcome. Superseded loads are not recorded.',
    labels: { screen: SCREENS, outcome: ['success', 'error'] as const },
  },
  stepUpRequests: {
    name: 'portal_drafting_step_up_requests_total',
    type: 'counter',
    help: 'Re-authentication (MFA step-up) requests started from approve and sign.',
    labels: {},
  },
  stepUpResults: {
    name: 'portal_drafting_step_up_results_total',
    type: 'counter',
    help: 'Re-authentication (MFA step-up) attempts that finished, by outcome. The request counter records the click; this records the result.',
    labels: { outcome: ['success', 'failure', 'error'] as const },
  },
  actions: {
    name: 'portal_drafting_actions_total',
    type: 'counter',
    help: 'Drafting changes the user completed, by action and outcome. A version conflict or a missing choice is failure. success means the session store accepted the change.',
    labels: { action: ACTIONS, outcome: ['success', 'failure', 'error'] as const },
  },
  generations: {
    name: 'portal_drafting_generations_total',
    type: 'counter',
    help: 'AI generation streams that ended, by kind and how: verified (a verdict), refused (a verdict with no text), error (an error frame), dropped (connection lost), stopped (by the user) or failed (a refusal or fault before the first byte).',
    labels: { kind: GENERATION_KINDS, result: GENERATION_RESULTS },
  },
} as const satisfies Record<string, Definition>

type Metrics = typeof METRICS
type Labels<K extends keyof Metrics> = { [L in keyof Metrics[K]['labels']]: Metrics[K]['labels'][L] extends readonly (infer V)[] ? V : never }

let warned = false

/**
 * The instrument for `def`, or undefined. Made on each use, not at import: the SDK defines an
 * instrument as soon as the page has an identity and needs this remote in the manifest for its
 * domain, which inside web-shell is true before ./App loads. The SDK keeps one instrument per name,
 * so a repeat call returns the same one. Standalone, with no manifest, it fails: that is logged once
 * and nothing is recorded (the standalone page exports no metrics anyway).
 */
function instrument(def: Definition): Counter | Histogram | undefined {
  try {
    const meter = getServiceMeter({ mfe: APP_ID })
    const labels = Object.keys(def.labels)
    return def.type === 'counter' ? meter.counter(def.name, def.help, labels) : meter.histogram(def.name, def.help, labels)
  } catch (error) {
    if (!warned) getLogger({ mfe: APP_ID }).warn('drafting metrics unavailable', { error, metric: def.name })
    warned = true
    return undefined
  }
}

/** Records one point of metric `key`; `labels` is typed to the metric's closed value sets. */
export function recordMetric<K extends keyof Metrics>(key: K, value: number, labels: Labels<K>): void {
  const def: Definition = METRICS[key]
  const inst = instrument(def)
  if (!inst) return
  if (def.type === 'counter') (inst as Counter).add(value, labels as Record<string, string>)
  else (inst as Histogram).record(value, labels as Record<string, string>)
}

/** One finished screen load: the counter and its duration. An aborted load is not finished. */
export function recordScreenLoad(e: { screen: DraftingScreen; trigger: LoadTrigger; outcome: LoadOutcome; seconds: number }): void {
  recordMetric('screenLoads', 1, { screen: e.screen, trigger: e.trigger, outcome: e.outcome })
  recordMetric('screenLoadDuration', e.seconds, { screen: e.screen, outcome: e.outcome })
}

/** The user started MFA step-up from approve and sign. */
export function stepUpRequested(): void {
  recordMetric('stepUpRequests', 1, {})
}

/** The telemetry port: metrics here, logs in ./logs and traces in ./traces, all through the SDK. */
export const metricsTelemetry: DraftingTelemetry = {
  log,
  span,
  screenLoadFinished: recordScreenLoad,
  stepUpRequested,
  stepUpFinished: recordStepUpResult,
  actionFinished: recordAction,
  generationFinished: recordGeneration,
}

/** Step-up finished. success is recorded only after reauthenticate() resolves and the approval is stored. */
export function recordStepUpResult(outcome: ActionOutcome): void {
  recordMetric('stepUpResults', 1, { outcome })
}

/** A drafting change the session store accepted (success) or refused (failure). */
export function recordAction(action: DraftingAction, outcome: ActionOutcome): void {
  recordMetric('actions', 1, { action, outcome })
}

/** An AI generation stream ended. */
export function recordGeneration(kind: GenerationKindLabel, result: GenerationResultLabel): void {
  recordMetric('generations', 1, { kind, result })
}
