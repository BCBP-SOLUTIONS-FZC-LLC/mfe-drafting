# Tests

Vitest 5, happy-dom, Testing Library. Config: [`vitest.config.ts`](../vitest.config.ts).

| Directory | What it exercises |
|---|---|
| [`unit/`](unit/) | Domain rules, use cases, the stream state machine (`GenerationSession`), the real and fixture AI adapters, the composition root and its flag, metrics against the observability standard, standalone bootstrap |
| [`e2e/`](e2e/) | Embedded `App` under `/drafting/*`: `app-flows` (overview, C9, version conflict, C10 MFA, C11 outline), `ask-ai` (every scripted case, validation, the requests sent, Insert / Replace / Regenerate), `generation-states` (run statuses, section states, failure reasons) |

Helpers: `fixtures/platform.ts` (`startPlatform()`, `platform.Wrapper`). Inject dependencies with `createDependencies({...})` in a `DependenciesProvider` (a scripted `GenerationStream`, a custom repository). The real adapter is tested against the SDK's `mockApi` and `mockSse`; modules are not mocked.

## Commands

```bash
npm test
npm run test:coverage
npm run test:ci
```

`test:ci` runs coverage then [`.github/scripts/coverage-gate.mjs`](../.github/scripts/coverage-gate.mjs) at **95%** statements, branches, functions, and lines. Override locally with `COVERAGE_THRESHOLD`.
