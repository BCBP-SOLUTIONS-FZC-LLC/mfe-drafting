# Logs and traces

Logs, metrics and traces leave this remote only through the platform SDK (`@bcbp-solutions-fzc-llc/frontend-sdk`, built from platform-reactcommon). The remote has no `console` output, no `@opentelemetry/*` import, no beacon and no exporter of its own. `test/unit/no-sdk-duplicates.test.ts` fails the build if one appears, and if a layer other than `src/infrastructure` imports the SDK's logging, metrics or tracing runtime.

| Signal | SDK subpath | Where it is used | How the rest of the code reaches it |
|---|---|---|---|
| Metrics | `/metrics` (`getServiceMeter`) | `src/infrastructure/telemetry/metrics.ts` | `DraftingTelemetry` methods (`screenLoadFinished`, `actionFinished`, …); inventory in [`metrics.md`](metrics.md) |
| Logs | `/logging` (`getLogger`) | `src/infrastructure/telemetry/logs.ts` | `telemetry.log(level, message, fields)` |
| Traces | `/tracing` (`getTracer`, `withSpan`) | `src/infrastructure/telemetry/traces.ts`, `generationStream.http.ts` | `telemetry.span(name, fn, attrs)` |

Application and presentation get `telemetry` from `useDependencies()`; they never import the SDK runtime for these. The shell starts all three (`initializeMetrics`, `initializeTracing`, the log shipper, OTLP to `/otel`, consent-gated); the standalone page exports none, and every call is then a no-op.

## Logs

The SDK adds the envelope (identity, `mfe`, page route, `trace_id`, `request_id`) and redacts the value of any sensitive field name. Fields are bounded facts. **Never** log draft text, answers, evidence excerpts, tokens or a person's identifiers; the request id finds the rest server-side.

| Message | Level | When |
|---|---|---|
| `drafting <screen> failed to load` | warn | A screen read failed (`useLoadable`); carries the problem |
| `drafting run: stored artefact read failed` | warn | A-1, A-4 or A-3 failed under C11; the screen keeps working on W-2 (`read` = `artefact`, `sections`, `version`) |
| `drafting evidence: section list read failed` | warn | A-4 failed; only the review flag is lost |
| `drafting evidence: stored version read failed` | warn | A-2 or A-3 failed; the tier stays "Not graded" |
| `generation stream: malformed frame` | warn | A draft or verdict frame was not JSON; the frame itself is not logged |
| `drafting metrics unavailable` | warn, once | The remote is not in the manifest, so the SDK cannot scope metrics |

## Traces

| Span | Attributes | Covers |
|---|---|---|
| `drafting.screen.load` | `screen`, `trigger` | One screen read (`useLoadable`, and `useAsync` given a `screen`) |
| `drafting.run.read` | `trigger` | One W-2 read under C11 (first read, poll or event) |
| `drafting.search` | — | One R-1 search |
| `drafting.ai.stream` | `kind` (`answer`, `draft`, `regenerate`) | One AI stream, from the request to the verdict, error frame, drop or Stop; a drop or a fault marks it failed |

With `drafting.ai.live` on, `ApiClient` also makes a request span per call and writes `traceparent` for the page's own origin and the allow-listed ones (`api.propagationAllowlist`); these spans are children of the ones above where the call starts synchronously inside them. Attribute values are redacted like log fields; keep ids, text and tokens out of them.

## Adding one

1. A new log or span goes through `DraftingTelemetry`, not an SDK import. A metric follows [`metrics.md`](metrics.md).
2. Name spans `drafting.<noun>.<verb>`; keep attributes to closed sets.
3. Add the row above in the same PR, and a test against the test platform's `logs` and `spans` (`test/unit/infrastructure/telemetry.test.ts`).
