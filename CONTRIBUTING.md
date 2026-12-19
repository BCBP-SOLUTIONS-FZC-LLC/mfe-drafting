# Contributing

Changes land through a pull request. CI on `main` and `master` is the gate that publishes an image when workflows are present. This guide matches the local hook in `.githooks/pre-commit` and the same process as `mfe-dashboard`.

## Setup

Node **26** (`.nvmrc`; `engines` stays `>=22`).

```bash
npm ci
npm run hooks:install
npm run lint && npm run typecheck && npm run arch-lint
npm run test:ci
npm run build && npm run budget
```

`hooks:install` copies `.githooks/pre-commit` to `.git/hooks/pre-commit`. Run it again after that file changes. Git for Windows executes the hook with Bash. The hook does **not** run Vitest, Hadolint, Trivy, or the smoke script. Those stay in CI.

The hook rejects:

- a staged `.env` or `docker.local.env`
- HTML entities `&gt;`, `&lt;`, `&amp;` in `.github/workflows` or `.github/scripts`
- CRLF in `.github/scripts`, workflows, `Dockerfile`, `nginx/`, or `.githooks`
- a `FROM` line that is not `image:tag@sha256:…`
- a missing `.dockerignore`
- `npx tsc --noEmit` when `node_modules/typescript` is present

## What a change has to keep true

- Federation name stays `drafting`, the expose stays `./App`, and React stays a strict singleton from the shell (`rsbuild.config.ts`).
- `./App` takes no props. Adding a required prop is a breaking change ([VERSIONING.md](VERSIONING.md)).
- Remote routes stay `/drafting/*` under the workspace basename. The signed-in URL is still `/t/<slug>/drafting/…`. Changing that prefix is a breaking change ([VERSIONING.md](VERSIONING.md)).
- A new runtime setting is documented in [README.md](README.md) and added to `public/config/runtime.json` and `config/runtime.local.json`. It is not a Docker build arg.
- Theme preference stays on the SDK `storage('drafting')` keys `appTheme` and `themeMode`. Do not call `localStorage` directly.
- nginx keeps `/healthz`, port 8080, and no-cache on `remoteEntry.js`.
- Evidence tier badges remain above draft text on Review and Approval screens.

## Extending the remote

### Adding a screen

Add the route in `src/app/routes/DraftingRoutes.tsx`, the page under `src/presentation/pages/`, and its strings to `src/app/configuration/locales/en.json`. If web-shell's sub-menu should link to it, say so in the PR: the menu is the shell's. Add an axe case to `test/integration/accessibility.test.tsx` and an e2e case. Do not rename `sections/sec-methodology?mode=draft`, `generate/gen-tech-1` or the approve route.

### Reading data

Add a use case in `src/application/use-cases/` over a port or `DraftingRepository`, bind it in `src/app/providers/dependencies.ts`, and read it in a page through `useAsync(name, load, key, screen?)` or `useLoadable` (TanStack Query). Give each distinct read its own `name`: call sites with the same name and key share one fetch. Never call `fetch` or import infrastructure from a page.

### Adding an infrastructure adapter

Implement the port or the domain contract under `src/infrastructure/`, wire it only in `src/app/providers/dependencies.ts`, and test it against the SDK's `mockApi` / `mockSse`. AI streams go through `GenerationStream` ([ADR 0007](docs/architecture/adr/0007-ai-streams-behind-a-port.md)); never write a stream reader.

### Using the platform SDK

Before writing a helper, check the SDK's public exports (`formatDate`, `formatNumber`, `newRequestId`, `storage`, `problemMessage`, `useApi`, `getFlag`, …). `test/unit/no-sdk-duplicates.test.ts` fails on a re-implementation, on `console`, on `@opentelemetry/*`, and on an SDK logging, metrics or tracing import outside `src/infrastructure`. If the SDK lacks something, write it up for platform-reactcommon (see [CLAUDE.md](.claude/CLAUDE.md)).

### Adding a metric, a log or a span

Through `DraftingTelemetry` only. A metric: [docs/observability/metrics.md](docs/observability/metrics.md) (Tier 3 `portal_drafting_*`, closed label values, inventory row in the same PR). A log or span: [docs/observability/logs-and-traces.md](docs/observability/logs-and-traces.md) (bounded fields; never draft text, evidence, tokens or personal ids), with a test against the test platform's `logs` / `spans`.

### Adding or changing user-facing text

A key in `src/app/configuration/locales/en.json`, used with `useT`. No literal text in JSX; no duplicate key (`i18n-catalog` fails).

### Adding an nginx location

Edit `nginx/default.conf`, then `test/smoke/deployment.test.ts` and, if a header changes, the headers in `nginx/*.conf` (the browser suite reads them from there). Run the smoke suite against the image.

## Tests

| Layer | Directory | Use it for |
|---|---|---|
| Unit | `test/unit` | Domain rules, use cases, the stream state machine, both AI adapters, the composition root, hooks, metrics, logs and spans |
| Source scans | `test/unit/layer-rules`, `no-sdk-duplicates`, `i18n-catalog` | A rule about the whole source tree |
| Integration | `test/integration` | axe on every screen |
| Contract | `test/contract` | What web-shell relies on, and the manifest entry |
| End to end | `test/e2e` | Render `App` inside `MemoryRouter` (embedded): C9–C11, Ask AI cases, run and section states |
| Smoke | `test/smoke` | The served image (`SMOKE_BASE_URL=… npm run test-smoke`) |
| Browser | `test/browser` | The production build in three engines (`npm run build && npm run test-browser`) |

Use `startPlatform()` / `platform.Wrapper` and `createDependencies({...})` from `test/fixtures/`; use `fakeTelemetry()` for a telemetry port. Do not mock SDK or `src` modules. A hook that reads through TanStack Query needs a `QueryClientProvider` (`createQueryClient()`); rendering `<App />` provides one.

### Tests that protect the contract (do not weaken)

- `.dependency-cruiser.cjs` (`npm run arch-lint`) and `test/unit/arch-lint.test.ts`, `layer-rules.test.ts`: every dependency under `src/` is declared and points the right way. A new folder under `src/` needs a component in the config.
- `test/unit/hardcoded-text.test.ts`: no literal user-facing text in `src/presentation` or `src/app`.
- `test/unit/no-sdk-duplicates.test.ts`: no SDK re-implementation; telemetry only through the SDK and the port.
- `test/unit/metrics/metrics.test.tsx`: the metric definitions and the inventory page agree, under the SDK's own rules.
- `test/contract/shell-contract.test.tsx`: the shell's menu links resolve; `./App` takes no props.
- `test/integration/accessibility.test.tsx`: no axe violation on any screen.
- `test/browser/drafting.spec.ts`: the production build under the image's CSP, and the container contract in a real browser. One case, colour contrast, is `test.fail()` for a known defect; remove the line when it is fixed.

### Browser and smoke notes

Install engines once with `npx playwright install chromium firefox webkit`. The browser suite needs a fresh `npm run build`. Smoke needs a running image (README, [test/smoke](test/smoke/README.md)). happy-dom does not compute layout, so colour contrast is checked only in the browser suite.

### Coverage gate

`npm run test:ci` must stay at or above 95% statements, branches, functions, and lines. The check is `.github/scripts/coverage-gate.mjs`, not a Vitest threshold.

## Docs to touch

| You changed | Update |
|---|---|
| `src/`, dependencies, Dockerfile, nginx, `rsbuild.config.ts`, `index.html` | `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) |
| A route or runtime-config field (including the flag `drafting.ai.live`) | [README.md](README.md) and, if the contract moved, [VERSIONING.md](VERSIONING.md) |
| An AI request, frame or vocabulary | [docs/lld](docs/lld/mfe-drafting-lld.md) §6 and §8 |
| A metric, a log message or a span | `docs/observability/metrics.md`, `docs/observability/logs-and-traces.md` |
| A test layer, a source scan or a deviation from the constitution | [test/README.md](test/README.md), [docs/architecture/assessment.md](docs/architecture/assessment.md) and an ADR |
| A pipeline job | [docs/pipeline/README.md](docs/pipeline/README.md) and the matching runbook |

## Branches and commits

`feat/…`, `fix/…`, `docs/…`, `chore/…`. Commit subjects say why.

## Releases

Maintainers tag `vX.Y.Z` after the changelog has `## [X.Y.Z] - YYYY-MM-DD`. Image tags drop the `v`. Details: [VERSIONING.md](VERSIONING.md) and [docs/runbook-release.md](docs/runbook-release.md).
