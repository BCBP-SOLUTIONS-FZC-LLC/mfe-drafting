# Tests

Vitest 5, happy-dom, Testing Library. Config: [`vitest.config.ts`](../vitest.config.ts).

| Directory | What it exercises |
|---|---|
| [`unit/`](unit/) | Layer rules, SDK-duplicate and platform-rule scans, message catalogs, domain rules, use cases, the stream state machine (`GenerationSession`), the real and fixture AI adapters, the composition root and its flag, metrics against the observability standard, standalone bootstrap |
| [`integration/`](integration/) | axe-core over every screen (colour contrast is left to the browser suite) |
| [`contract/`](contract/) | What web-shell relies on: the Drafting sub-menu links resolve, `./App` takes no props, platform packages pinned to one version, `dist/remote-manifest-entry.json` schema and integrity (skips without a build) |
| [`smoke/`](smoke/README.md) | The nginx image: document and CSP, SPA rule, `remoteEntry.js` headers, assets, 404s, runtime config (`npm run test-smoke`, needs `SMOKE_BASE_URL`) |
| [`browser/`](browser/README.md) | Playwright on the production build in three engines under the image's headers, and the remote loaded cross-origin with its integrity (`npm run test-browser`) |
| [`e2e/`](e2e/) | Embedded `App` under `/drafting/*`: `app-flows` (overview, C9, version conflict, C10 MFA, C11 outline), `ask-ai` (every scripted case, validation, the requests sent, Insert / Replace / Regenerate), `generation-states` (run statuses, section states, failure reasons) |

Helpers: `fixtures/platform.ts` (`startPlatform()`, `platform.Wrapper`, `fakeTelemetry()`). A hook that reads through TanStack Query needs a `QueryClientProvider` with `createQueryClient()` from `src/app/App.tsx`; rendering `<App />` provides one. Inject dependencies with `createDependencies({...})` in a `DependenciesProvider` (a scripted `GenerationStream`, a custom repository). The real adapter is tested against the SDK's `mockApi` and `mockSse`; modules are not mocked.

## Commands

```bash
npm test
npm run test:coverage
npm run test:ci
```

`test:ci` runs coverage then [`.github/scripts/coverage-gate.mjs`](../.github/scripts/coverage-gate.mjs) at **95%** statements, branches, functions, and lines. Override locally with `COVERAGE_THRESHOLD`.
