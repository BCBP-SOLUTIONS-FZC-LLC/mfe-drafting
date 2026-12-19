# mfe-drafting

Section drafting, AI assist, approval/sign, and automated generation remote for the BCBP shell. Remote name **`drafting`** (`pluginPlatform({ role: 'remote', name: 'drafting' })`, container `__platform_mfe_drafting`). web-shell loads `remoteEntry.js` and mounts `./App` at `/t/<slug>/drafting/*`. The shell draws the frame (sidebar, header, user menu, sign-out). This repo signs nobody in. Tender screens C1–C8 / C12–C17 belong to `mfe-tender`.

`package.json` is private. Consume the GHCR image or the release tarball. Do not `npm install` this package. Versioning rules are in [VERSIONING.md](VERSIONING.md).

## Status

| Area | State |
|---|---|
| Platform SDK, webpack-preset, eslint-plugin | `1.0.0-alpha.12`, exact pins, the version web-shell `0.8.1` is on (unchanged since `0.7.0`). The shell must be deployed first |
| Section, approval and generation data | **Fixtures.** There is no drafting API yet (Tender's Section reads are not built). `tenderId`, `tenderSectionRef` and `sectionType` on a section are fixture values |
| AI streams (Ask AI) | Built behind the `GenerationStream` port. **Fixture adapter by default.** The real adapter (Retrieval & Generation through `ApiClient.stream()`) is used only when the runtime flag `drafting.ai.live` is `true` |
| Evidence, run and section vocabularies | Follow the R&G contract (evidence tier, eight run statuses, five section states). See [docs/lld](docs/lld/mfe-drafting-lld.md) §6 |
| Write access | `use:ai-drafting` and not read-only. Needs **web-shell `v0.7.1` or later** in the environment |
| Server state, logs, metrics, traces | TanStack Query for reads ([ADR 0001](docs/architecture/adr/0001-platform-sdk-is-the-client-stack.md) amendment). Logs, metrics and traces go only through the platform SDK, behind the `DraftingTelemetry` port ([docs/observability](docs/observability/logs-and-traces.md)) |
| Tests | Unit, integration (axe), contract, e2e, smoke (nginx image) and a Chromium / Firefox / WebKit browser suite; layer and SDK-reuse guards in CI ([ADR 0010](docs/architecture/adr/0010-test-layers-and-layer-scan.md)). Smoke and browser run in CI (`smoke` and `browser` jobs) and locally |
| CI | The `mfe-operator` pipeline: test, quality, OWASP, image, Trivy, smoke, publish, release. Not yet run on GitHub (billing) or required on `main` |

Open items and the assumptions to confirm before turning `drafting.ai.live` on: [LLD §15](docs/lld/mfe-drafting-lld.md#15-open-items).

## Mental model

| Piece | Role |
|---|---|
| `src/app/App.tsx` | Exposed `./App`. Takes no props. Relative routes when a router already exists, otherwise its own `BrowserRouter` |
| `src/app/layouts/PageLayout.tsx` | The page outlet and an error boundary. No navigation, header or user menu: the shell draws them |
| `src/app/providers/dependencies.ts` | Composition root. Binds use cases, telemetry and the AI adapters (fixture or real, by flag). `App.tsx` also provides the one TanStack `QueryClient` |
| `src/presentation/pages/DraftingHomePage.tsx` | Overview, links into C9–C11 |
| `src/presentation/pages/SectionWorkspacePage.tsx` | C9 draft/review workspace, unsupported claims, gaps, version conflict |
| `src/presentation/components/drafting/AskAiDrawer.tsx` | C9a Ask AI: draft, improve, question, regenerate. Streams, verdict, Insert / Replace |
| `src/presentation/pages/ApproveSignPage.tsx` | C10 approve & sign, MFA, invalidation |
| `src/presentation/pages/SourcesPage.tsx` | C9b: the ranked sources of a retrieval set (R-5) |
| `src/presentation/pages/GenerationDashboardPage.tsx` | C11 outline approval, run status, section states, quota pause |
| `src/application/use-cases/generation.ts` | `GenerationSession`: the stream state machine (framework-free) |
| `src/application/ports/` | `generationStream`, `artefactContent`, `retrievalSets`, `telemetry` (metrics, `log`, `span`) |
| `src/infrastructure/api/generationStream.http.ts` | The real adapter over `ApiClient.stream()` and A-9 / A-7 |
| `src/infrastructure/fixtures/` | Session fixtures (`snapshot.ts`, `draftingRepository.ts`) and the scripted AI streams (`generationStream.ts`) |
| `nginx/default.conf` | Static host for the production image |

`./App` takes **no props**. The user, sign-out and theme belong to the shell. Standalone (`npm run dev`), the page applies the stored theme and logout goes to `auth.signInUrl` from `/config/runtime.json`.

## Routes

The remote's own routes are `/drafting/*`. The workspace basename (`/t/<slug>`, from the SDK) is applied once, so a signed-in workspace sees `/t/<slug>/drafting/…`.

| Screen | Path under the basename |
|---|---|
| Overview | `/drafting` |
| C9 Section workspace | `/drafting/sections/:sectionId?mode=draft\|review` |
| C10 Approve & sign | `/drafting/approve/:deliverableId` |
| C11 Generation | `/drafting/generate/:jobId` |
| C9b Why these sources | `/drafting/sources/:retrievalSetId?chunk=<chunk_id>` |

web-shell's Drafting sub-menu links to `sections/sec-methodology?mode=draft`, `generate/gen-tech-1` and the approve route, so those fixture ids must not be renamed.

| How it is opened | Paths |
|---|---|
| Inside the shell | Shell basename `/t/<slug>`, this remote's route `/drafting/*` |
| Alone (`npm run dev`) | `/` and unknown paths redirect to `/drafting`. A URL already under `/t/<slug>/` keeps that workspace as the basename |

Dev server: `http://localhost:5004` (`strictPort`). The image listens on **8080**.

## Federation

`rsbuild.config.ts` has two environments that write to one `dist/`:

| Environment | What it is |
|---|---|
| `remote` | The Module Federation remote: name `drafting`, `remoteEntry.js`, exposes `./App`. React, the OTel API and the platform SDK are strict singletons from the shell (the SDK is never bundled) |
| `standalone` | The page served at `/`: no federation, SDK bundled, anonymous SDK defaults |

`config/remote-manifest-entry.mjs` writes `dist/remote-manifest-entry.json` (the SRI hash of `remoteEntry.js`) after the build.

## AI streams

Ask AI reads three POST streams (R-2 answers, R-3 section drafts, A-6 regenerate) through the `GenerationStream` port. Never write a `fetch` reader or read the token: the SDK's `ApiClient.stream()` owns both.

| | Fixture adapter (default) | Real adapter |
|---|---|---|
| When | `drafting.ai.live` is off or absent | Runtime flag `drafting.ai.live` is `true` (runtime config `flags`, or a tenant flag). Read on every call |
| Source | `src/infrastructure/fixtures/generationStream.ts`: scripted frames with delays | `src/infrastructure/api/generationStream.http.ts` over `ApiClient.stream()` |
| Choosing a case | Standalone only: `?aiCase=<scenario>` (see `SCENARIOS`). Inside the shell the URL is ignored | n/a |

Requests are camelCase in the app and snake_case on the wire (`tender_section_ref`, `user_prompt`, `scope.collection_types`, `base_version_id`). The stream follows [LLD §8](docs/lld/mfe-drafting-lld.md#8-the-ai-stream-contract): one stream per Section, an `Idempotency-Key` per intent, replay with the same key after a drop, then the stored text is read with A-9 by the verdict's `section_version_no` (the partial text is never shown as verified). R-3 and A-6 wait up to 45 s for the first byte. After the verdict, a `[c-NN]` marker opens its source (R-5) when R&G sent a `citation_map`, and a verified claim opens its (corrected) chunks either way. Switching a whole environment off remains the shell's kill switch, `remote.drafting.disabled`.

## Access

Write buttons use `useDraftingAccess`: `use:ai-drafting` and a workspace that is not read-only ([ADR 0008](docs/architecture/adr/0008-use-ai-drafting-access.md)). web-shell `v0.7.1` grants it to every role. **Compatibility:** deploy this remote only with web-shell `v0.7.1` or later; on `v0.7.0` or earlier no role holds the permission, so nobody can write.

## nginx

| Path | Behaviour |
|---|---|
| `GET /healthz` | `200` and body `ok` |
| `GET /` | SPA document (`id="app"`) |
| `GET /remoteEntry.js` | `Cache-Control: no-cache`, CORS open, `Cross-Origin-Resource-Policy: cross-origin` |
| `/assets/*` and hashed `*.js`/`*.css` | immutable, 1 year |
| `/config/runtime.json` | `no-cache` |
| anything else | `try_files` back to `index.html` |

## Repository layout

```
src/app/                         composition root: App.tsx, bootstrap/, routes/, layouts/PageLayout, providers/, configuration/ (i18n, locales/en.json), styles/
src/presentation/                pages/, components/ (ask, drafting), features/ (useAsync and useLoadable over TanStack Query, useRun, useSearch, useDraftingAccess, useGenerationSession), theme/, dependencies.tsx
src/application/                 use-cases/ (drafting, generation), ports/ (generationStream, artefactContent, retrievalSets, telemetry)
src/domain/                      entities/ (drafting, generation), rules/section.ts, repositories/ (DraftingRepository contract)
src/infrastructure/              api/ (real adapters), fixtures/, telemetry/ (metrics, logs, traces), storage/, configuration/standalone.ts, auth/signIn.ts
src/shared/                      constants/, hooks/ (useDismiss, useFocusTrap), ui/themes.ts
test/                            unit/ (app, application, domain, infrastructure, metrics, presentation, shared, plus the source scans), integration/ (axe), contract/, e2e/, smoke/, browser/ (Playwright), fixtures/
docs/                            lld/, architecture/ (ADRs, assessment, mermaid), observability/, pipeline/, runbooks
.claude/                         guidance for Claude Code (CLAUDE.md, architecture.md, operations.md)
rsbuild.config.ts, nginx/default.conf, Dockerfile
```

## Local setup

Node **26** (`.nvmrc`; `engines` stays `>=22`). The `@bcbp-solutions-fzc-llc/*` packages come from GitHub Packages, so you need a token with `read:packages`. From this directory:

```bash
export NODE_AUTH_TOKEN=$(gh auth token)   # after: gh auth refresh -s read:packages
npm ci
npm run hooks:install
npm run dev
```

Open `http://localhost:5004`. You land on `/drafting`. Logout navigates to `auth.signInUrl` in `config/runtime.local.json` (`http://localhost:5001/`). Try an AI case with `http://localhost:5004/drafting/sections/sec-methodology?aiCase=drop`.

The shell, when you want them together, loads this remote from `http://localhost:5004/remoteEntry.js` (name `drafting`). Its dev server also proxies Retrieval & Generation (`DEV_LLM_*`) for the real adapter.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Rsbuild on port 5004 |
| `npm run build` | `tsc`, empty `dist/`, both Rsbuild environments, the manifest entry |
| `npm run lint` | ESLint (platform rules) |
| `npm run typecheck` | `tsc` over `src/` and `test/` (`tsconfig.test.json`) |
| `npm run arch-lint` | dependency-cruiser: every dependency in `src/` declared in `.dependency-cruiser.cjs` |
| `npm run budget` | Gzip size budget on `dist/` (run `npm run build` first) |
| `npm test` | Vitest once |
| `npm run test-unit`, `test-integration`, `test-contract`, `test-e2e` | One layer of Vitest |
| `npm run test-smoke` | The served image or a deployment, GET only; needs `SMOKE_BASE_URL` ([test/smoke](test/smoke/README.md)) |
| `npm run test-browser` | Playwright in three engines on `dist/`; run `npm run build` first ([test/browser](test/browser/README.md)) |
| `npm run test:coverage` | Vitest with the v8 report |
| `npm run test:ci` | Coverage plus the 95% gate (`.github/scripts/coverage-gate.mjs`) |
| `npm run hooks:install` | Copy `.githooks/pre-commit` into `.git/hooks` |
| `npm run preview` | Preview the production build on port 5004 |

## Tests

Vitest 5, happy-dom, Testing Library. Tests live in `test/`, not `src/` ([ADR 0002](docs/architecture/adr/0002-tests-stay-outside-src.md)). See [test/README.md](test/README.md).

| Layer | Path | What it exercises |
|---|---|---|
| Unit | `test/unit` | Domain rules, use cases, the stream state machine, both AI adapters (the real one against the SDK's `mockApi` / `mockSse`), the composition root and flag, TanStack readers, metrics, logs and traces against the SDK's in-memory collector, standalone bootstrap |
| Source scans | `test/unit/layer-rules`, `no-sdk-duplicates`, `i18n-catalog` | Every import points the right way; nothing reimplements an SDK export (formatting, ids, storage, logging); no `console`, `@opentelemetry/*` or SDK telemetry import outside `infrastructure`; no duplicate message key |
| Integration | `test/integration` | axe-core over every screen and error state |
| Contract | `test/contract` | What web-shell relies on: the Drafting sub-menu links resolve, `./App` takes no props, the SDK packages share one version, `dist/remote-manifest-entry.json` matches its schema and integrity |
| End to end | `test/e2e` | The embedded `App`: overview, C9 workspace, C9a Ask AI (every scripted case and the requests it sends), C9c versions, C10 approve/MFA, C11 run statuses and section states, C18 |
| Smoke | `test/smoke` | The nginx image: document and CSP, the SPA rule, `remoteEntry.js` headers, immutable assets, 404 paths, runtime config |
| Browser | `test/browser` | The production build in Chromium, Firefox and WebKit under the image's headers; the remote loaded cross-origin with its integrity, as the shell does |

The gate requires **95%** statements, branches, functions, and lines on `src/**/*.{ts,tsx}`. Thresholds are not in the Vitest config. `COVERAGE_THRESHOLD` overrides the gate locally.

## Environment

| Setting | When | Default |
|---|---|---|
| `auth.signInUrl` in `/config/runtime.json` | Runtime. Standalone logout target | page root (`/`) in the image; `http://localhost:5001/` in local dev |
| `flags["drafting.ai.live"]` in `/config/runtime.json` (or a tenant feature flag) | Runtime. Turns the real AI adapter on | off |

Each environment mounts its own `runtime.json`. Nothing environment-specific is compiled into the bundle (`BUILD_VERSION` is the only build-time value).

## Image

```bash
export NODE_AUTH_TOKEN=$(gh auth token)
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN -t mfe-drafting:dev .
docker run --rm -p 18084:8080 mfe-drafting:dev
```

Or with Compose (`docker-compose.yml`: the same image behind a local Envoy gateway, `dev/envoy/envoy.yaml`, on loopback port 18084; `/api/*` goes to a mock Retrieval & Generation (`scripts/mock-rg-api.mjs`, with `drafting.ai.live` on through `config/runtime.compose.json`; type "quota", "missing", "error", "drop", "refuse", "supported" or "conflict" in a prompt to get that case) with streaming unbuffered, `/otel/*` answers 204, the rest goes to the image; read-only filesystem, no capabilities, `config/runtime.local.json` mounted as the runtime config, a `/healthz` healthcheck):

```bash
export NODE_AUTH_TOKEN=$(gh auth token)
docker compose up --build -d      # then http://127.0.0.1:18084/drafting
docker compose down
```

`GET http://127.0.0.1:18084/healthz` returns `ok`. Map host port **18084** when something else already uses 8080.

Bases are digest-pinned in the Dockerfile (`node:26-bookworm`, `nginxinc/nginx-unprivileged`). The process runs as uid **101**. `dist/` is build output: it is git-ignored.

Published name (when CI is wired): `ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting`. A Git tag `v0.1.0` becomes the image tag `0.1.0` (no `v`). See [VERSIONING.md](VERSIONING.md).

## CI

Same pipeline as `mfe-operator` (`.github/workflows/`), with a `browser` job (Chromium, Firefox and WebKit in Playwright's image) and the smoke suite run against the built image inside `smoke`. `validate-quality` also runs `arch-lint` and the test-and-source typecheck, and `validate-test` the bundle budget (`npm run budget`). Details: [docs/pipeline/README.md](docs/pipeline/README.md).

| Workflow | Gate |
|---|---|
| `ci.yml` (pull request, push to `main` / `master`) | `validate-test` (Vitest, 95% gate, `npm run build`), `validate-quality` (lint, workflow hygiene, digest-pinned `FROM`, `npm audit`), `validate-dependencies` (OWASP, CVSS ≥ 7, needs the secret `NVD_API_KEY`), `build-image` (Hadolint), Trivy, smoke tests, PR summary; on push also publish and Cosign-sign the image |
| `changelog-check.yml` | A PR touching `src/`, dependencies, the Dockerfile, nginx, `rsbuild.config.ts` or `index.html` also touches `CHANGELOG.md` |
| `release.yml` (tag `vX.Y.Z`) | Validate, changelog entry, bundle, image (scan, SBOM, provenance, sign), GitHub Release |

Runbooks: [coverage](docs/runbook-coverage-gate.md), [image scan](docs/runbook-image-scan.md), [release](docs/runbook-release.md).

## Out of scope

Sign-in, token storage, Tender C1–C8 / C12–C17, loading other remotes, and the AI services themselves belong elsewhere. This repo does not deploy a cluster and has no Helm chart.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md).

## Related docs

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [docs/observability/](docs/observability/metrics.md): metrics, [logs and traces](docs/observability/logs-and-traces.md)
- [docs/lld/mfe-drafting-lld.md](docs/lld/mfe-drafting-lld.md): the contract, domain model, AI stream, open items
- [CHANGELOG.md](CHANGELOG.md)
- [docs/README.md](docs/README.md)
- [.claude/CLAUDE.md](.claude/CLAUDE.md): guidance for Claude Code
