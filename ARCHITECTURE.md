# Architecture

`mfe-drafting` is the Module Federation remote **`drafting`**. web-shell loads `remoteEntry.js` and renders `./App` at `/t/<slug>/drafting/*`; the shell draws the frame (sidebar, header, user menu, sign-out), and `./App` takes no props. This process does not authenticate users. Section, approval and generation rows are fixtures in the bundle (there is no drafting API yet). The one outbound call it can make is to Retrieval & Generation for the AI streams, through the platform SDK, and only when the runtime flag `drafting.ai.live` is on. Tender screens C1–C8 / C12–C17 are owned by `mfe-tender`.

Diagram sources live in [docs/architecture/mermaid/](docs/architecture/mermaid). The fences below match those files. The contract, domain model and open items are in the [LLD](docs/lld/mfe-drafting-lld.md).

## Layers

```mermaid
flowchart TB
    host["web-shell\nloads remoteEntry.js"]
    bootstrap["src/app\nbootstrap, routes, providers"]
    presentation["src/presentation\npages, features, components"]
    application["src/application\nuse cases and ports"]
    domain["src/domain\nentities, rules, repository contract"]
    infrastructure["src/infrastructure\nfixtures, api, telemetry, storage, config"]
    r_and_g["Retrieval & Generation\nthrough the SDK ApiClient"]

    host --> bootstrap
    bootstrap --> presentation
    presentation --> application
    application --> domain
    infrastructure --> domain
    infrastructure --> application
    infrastructure -.->|"drafting.ai.live"| r_and_g
```

> Source: `docs/architecture/mermaid/layer-model.mmd`

| Module | Responsibility |
|---|---|
| `src/app/bootstrap/main.tsx` | Standalone page only: applies the stored theme, enables `?aiCase=` fixture cases, starts the runtime config, then mounts `<App />` on `#app` inside the SDK's error boundary. The shell imports `./App` and never runs it |
| `src/app/bootstrap/remote.ts` | Empty placeholder entry the remote build needs; the shell loads only `remoteEntry.js` |
| `src/app/App.tsx` | Exposed `./App`, no props. Picks embedded or standalone routing and provides the dependencies and one TanStack `QueryClient` (no retries: `ApiClient` retries; no refetch on focus: `useRefetchOnFocus`) |
| `src/app/layouts/PageLayout.tsx` | The page outlet with an error boundary keyed on the path. No navigation or header |
| `src/app/providers/dependencies.ts` | The composition root: the only place that builds the fixture repository, `metricsTelemetry` and the AI adapters, and chooses fixture or real by flag |
| `src/presentation/pages/*` | C9 workspace, C10 approve & sign, C11 generation dashboard, overview. They call use cases and ports from `useDependencies()` |
| `src/presentation/components/drafting/AskAiDrawer.tsx` | C9a: the form, the stream phases, the verdict, Insert / Replace, Regenerate, fact conflicts |
| `src/presentation/features/` | Server-state readers over TanStack Query (`useAsync`, `useLoadable`, `useDraftingData`), `useRun` (polling and events), `useSearch`, `useDraftingAccess`, `useGenerationSession` |
| `src/application/use-cases/drafting.ts` | Query and command use cases over `DraftingRepository` |
| `src/application/use-cases/generation.ts` | `GenerationSession`: the stream state machine. No React, browser or SDK beyond the problem type |
| `src/application/ports/` | `GenerationStream`, `ArtefactContent`, `RetrievalSets`, `DraftingTelemetry` |
| `src/domain/entities/` | `drafting.ts` (sections, approvals, runs) and `generation.ts` (the AI contract: tier, frames, verdict, requests) |
| `src/domain/rules/section.ts` | Version conflict, comment feed |
| `src/infrastructure/fixtures/` | Session repository, snapshot data, the scripted AI streams and their flag switch |
| `src/infrastructure/api/generationStream.http.ts` | The real AI adapter (45 s first byte on R-3 and A-6) and the A-9 reader over the SDK `ApiClient` |
| `src/infrastructure/telemetry/` | `metrics.ts` (the only meter, names in `docs/observability/metrics.md`), `logs.ts` and `traces.ts`: all through the SDK, reached by the rest of the code only through `DraftingTelemetry` ([logs and traces](docs/observability/logs-and-traces.md)) |
| `nginx/default.conf` | Port 8080, `/healthz`, no-cache federation files |

Shared singletons come from the shell through `pluginPlatform` in `rsbuild.config.ts`: React, React DOM, the OTel API and the platform SDK. CSS is emitted with the expose and comes from the shell's master CSS plus `src/app/styles/index.css`.

## Routing

```mermaid
flowchart TD
    start["App\nno props"]
    embedded{"Already inside\na router?"}
    relative["PageLayout outlet\nindex, sections, approve, generate"]
    browser["BrowserRouter"]
    drafting["/drafting/* under workspace basename"]
    root["* → /drafting"]

    start --> embedded
    embedded -->|yes| relative
    embedded -->|no| browser
    browser --> drafting
    browser --> root
    root --> drafting
```

> Source: `docs/architecture/mermaid/routing.mmd`

`useInRouterContext()` is the branch. Opened alone, `BrowserRouter` uses the SDK workspace basename (`/t/<slug>` from the current URL) and serves `/drafting/*`. Anything else redirects to `/drafting`. Inside a router that already mounted this remote, the same pages are relative (`index`, `sections/:sectionId`, `approve/:deliverableId`, `generate/:jobId`).

In-app links are `/drafting/...`, so the basename is applied once. Each screen calls `useRouteTemplate` with its `/t/:slug/drafting…` template. web-shell's Drafting sub-menu links to `sections/sec-methodology?mode=draft`, `generate/gen-tech-1` and the approve route, so those fixture ids and routes are part of the contract.

## Drafting navigation

```mermaid
flowchart LR
    home["Overview"]
    section["C9 Section workspace"]
    askAi["C9a Ask AI drawer"]
    approve["C10 Approve & sign"]
    generate["C11 Generation"]

    home --> section
    section --> askAi
    home --> approve
    home --> generate
```

> Source: `docs/architecture/mermaid/drafting-nav.mmd`

Evidence tier badges (Supported, Partly supported, Insufficient evidence, Not graded) sit above draft/review/approval content so quality is visible before body text. Three vocabularies are never mixed on one chip: the **evidence tier** of an output, the **run status** of a generation, and a section's **generation state**.

## AI streams

Ask AI reads `text/event-stream` responses to POST requests. The SDK's `ApiClient` is the only reader, so this remote never holds the access token and never writes its own `fetch` loop.

```mermaid
flowchart LR
    drawer["AskAiDrawer"]
    session["GenerationSession\nstate machine"]
    port["GenerationStream\nArtefactContent\nRetrievalSets ports"]
    switch{"flag\ndrafting.ai.live"}
    fixture["fixture adapter\nscripted frames"]
    http["http adapter\nApiClient.stream()"]
    rg["Retrieval & Generation\nR-2, R-3, A-6, A-7, A-9"]

    drawer --> session
    session --> port
    port --> switch
    switch -->|off| fixture
    switch -->|on| http
    http --> rg
```

> Source: `docs/architecture/mermaid/ai-adapters.mmd`

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> connecting: start (new key)
    connecting --> failed_before_start: problem before first byte
    connecting --> blocking: stream open
    blocking --> phase1: draft frame
    blocking --> verified: verdict (no text)
    phase1 --> phase1: draft frame
    phase1 --> verified: verdict
    phase1 --> refused: verdict with refusal
    phase1 --> unverified: error frame, drop or Stop
    blocking --> refused: verdict with refusal
    unverified --> connecting: replay (same key) or retry (new key)
    verified --> connecting: fact conflict resolved, regenerate
    failed_before_start --> connecting: retry
    refused --> connecting: retry
    verified --> idle: close
    refused --> idle: close
    unverified --> idle: close
    failed_before_start --> idle: close
```

> Source: `docs/architecture/mermaid/generation-stream.mmd`

| Rule | Where it is held |
|---|---|
| One stream per Section: Generate is disabled while a stream is open | `GenerationSession.active` |
| An `Idempotency-Key` per intent (one Generate click), reused on a replay, new for a retry | `GenerationSession.start/retry/replay` |
| After a drop, re-send with the same key. `409` with an in-flight generation id backs off 2, 4, 8 s up to 30 s | `replayWithBackoff` |
| A citation marker is a button only after the verdict and only with R&G's `citation_map`; it opens its chunk from R-5 under the caller's scope (holding an id grants nothing). A missing, purged or unreadable source shows its own state | `AskAiDrawer`, `SourcePanel`, `RetrievalSetCache` |
| A replayed verdict carries no text: read the stored version (A-9) by `sectionVersionNo`, never the artefact `versionNo`; no section number, no read. The partial text is never shown as verified | `finishWithVerdict`, `ArtefactContent` |
| Badge first, then text. Insert and Replace only after a verdict, only with the verified text, and only after the user accepts an `INSUFFICIENT` or `NOT_COMPUTED` result | `AskAiDrawer` |
| Requests are snake_case on the wire, frames camelCase in the app | `generationStream.http.ts` (`snakeize`, `camelize`) |
| The adapter is chosen per call from the flag `drafting.ai.live` | `switchedGenerationStream` |

## Logout and theme

Inside the shell, sign-out and theme are the shell's. Standalone, logout is `window.location.assign` of `auth.signInUrl` from `/config/runtime.json`, with one trailing slash removed; without that field the page root reloads. The standalone page applies the stored theme before mounting.

| Key | Values |
|---|---|
| `bcbp.appTheme` | `light`, `dark`, or a theme id |
| `bcbp.themeMode` | `light` or `dark` |

`readStoredAppTheme` prefers `bcbp.appTheme`, then `bcbp.themeMode`, then `light`.

## Browser storage

Theme keys `appTheme` and `themeMode` are written through the platform SDK `storage('drafting')`, which namespaces them per workspace and clears them on logout. Standalone mode, before sign-in, does not persist a theme. No tokens are written. The idempotency key lives in component state only, never in storage. Search text stays in React state. The drafting session is in memory and resets on reload.

## Image

`Dockerfile` builds with Node 26 and copies `dist` into `nginxinc/nginx-unprivileged`. `USER 101`. Listen 8080. `BUILD_VERSION` and `SOURCE_DATE_EPOCH` are labels. The GitHub Packages token is a BuildKit secret. Logout and the AI flag are not build args: each environment mounts `/config/runtime.json`.

`.dockerignore` excludes `.env` and `dist`. Nothing environment-specific is compiled into the bundle.

## Failure domains

| Failure | What the user sees |
|---|---|
| Unknown `:sectionId` or `:jobId` | “Section not found.” / “Generation job not found.” |
| Version conflict (simulated) | Modal with View Diff / Merge / Discard Mine |
| Refusal before the first AI byte (`422`, `403`, `409`, `413`, `429`) | A message in the drawer for that case; `429 QUOTA_EXHAUSTED` shows the billing prompt |
| Verdict with a refusal | “No answer: not enough evidence”, the reason, Rephrase / Try again |
| `error` frame, or a dropped connection | The text so far, labelled “Unverified draft”; Try again (new key) or Check the result (same key) |
| Stop | “Stopped — unverified”; the AI may finish in the background and still use tokens |
| Run suspended for quota | Paused panel: Buy tokens for `manage:subscription`, Upgrade for `change:plan`, otherwise “ask your admin” (no date for members; owners and admins see UM-T1's `period.end`) |
| Run suspended because the workspace is suspended | Paused; no action, it resumes on reactivation |
| Failed run, gap or failed section | The reason; sections that finished stay readable; a gap or failure never blocks the document |
| Approval content change (simulated) | Warning banner + Review Latest |
| A page throws while rendering | Only the page is replaced; the shell's sidebar keeps working |
| Shell and remote SDK versions diverge | The shell refuses the remote inside its boundary. The preset fails the build when the three platform packages differ from each other |

## Invariants

- Expose path is `./App` and the container name is `drafting`. `./App` takes no props.
- All three `@bcbp-solutions-fzc-llc/*` packages are the same exact version as web-shell's (`1.0.0-alpha.12`). Upgrade the shell first.
- Layers point inward. Presentation never imports infrastructure; adapters are chosen only in `src/app/providers/dependencies.ts`. `test/unit/layer-rules.test.ts` fails on a wrong import.
- Logs, metrics and traces leave only through the platform SDK, behind the `DraftingTelemetry` port; nothing re-implements an SDK export (formatting, ids, storage, logging). `test/unit/no-sdk-duplicates.test.ts` holds both.
- Server state is read through TanStack Query; the AI streams and the session store are not queries.
- The remote never reads the access token, never opens its own stream reader and never uses `openEventStream` for the AI routes.
- Write access is `use:ai-drafting` and not read-only (needs web-shell `v0.7.1`+). UI checks are hints; the API authorises.
- Per-environment values come from `/config/runtime.json`. Never compile one in.
- Every UI string is a key in `locales/en.json`.
- `/healthz` returns `ok` on port 8080.
- CI runs lint, the build (with `tsc`), the 95% coverage gate, `npm audit`, OWASP Dependency-Check, Hadolint, Trivy and the smoke tests before an image is published.

## Observability

Metrics, logs and traces go through the platform SDK only; the shell starts the pipeline (OTLP to `/otel`, consent-gated) and the standalone page exports nothing. Code reaches them through the `DraftingTelemetry` port, implemented under `src/infrastructure/telemetry/`.

| Signal | Where | Names |
|---|---|---|
| Metrics | `metrics.ts` | Tier 3 `portal_drafting_*`; the SDK injects `domain`, `service`, `environment`. Inventory, alerts and runbook: [metrics.md](docs/observability/metrics.md) |
| Logs | `logs.ts` | Warn records for failed reads, malformed stream frames and unavailable metrics; bounded fields only, never draft text, evidence or tokens |
| Traces | `traces.ts`, `generationStream.http.ts` | `drafting.screen.load`, `drafting.run.read`, `drafting.search`, `drafting.ai.stream` |

Full lists and rules: [logs-and-traces.md](docs/observability/logs-and-traces.md).

## Testing

Seven layers, each with its own folder (see [test/README.md](test/README.md)).

| Layer | Proves |
|---|---|
| `test/unit` | Domain, use cases, the stream state machine (including a late result after a reset), both AI adapters, the composition root and its flag, the TanStack readers, metrics against the observability standard, logs and spans in the SDK's in-memory collector |
| Source scans (in `test/unit`) | Layer direction; no SDK re-implementation; no `console`, `@opentelemetry/*` or SDK telemetry import outside `infrastructure`; unique message keys |
| `test/integration` | axe-core on every screen and error state (colour contrast is left to the browser suite) |
| `test/contract` | The shell's menu links resolve, `./App` takes no props, one SDK version, the manifest entry's schema and integrity |
| `test/e2e` | `<App />` in `MemoryRouter` (embedded), with injected dependencies where a test needs a scripted stream or a particular run |
| `test/smoke` | The nginx image's headers, SPA rule, 404s and runtime config (`npm run test-smoke`) |
| `test/browser` | The production build in Chromium, Firefox and WebKit under the image's CSP, and the remote loaded cross-origin with its integrity (`npm run test-browser`) |

Smoke and browser are not part of `npm test`; CI runs them in the `smoke` and `browser` jobs of `ci.yml` ([ADR 0010](docs/architecture/adr/0010-test-layers-and-layer-scan.md)).

## Threat notes

| Item | Note |
|---|---|
| `auth.signInUrl` | Read at runtime from `/config/runtime.json`. Logout is an open navigation to that origin. Do not take it from the query string |
| Access token | Held by the SDK. This remote never reads it, and a hand-written stream reader would need it |
| `?aiCase=` | Honoured only after the standalone entry enables it. Inside the shell the URL cannot pick a fixture case |
| Streamed text | Rendered as React text, never as HTML. A malformed frame is logged with the request id, never its content |
| Idempotency key | A UUID from the SDK's `newRequestId` per intent, held in component state, not in storage or a URL |
| Theme preference | Stored with the SDK `storage('drafting')`. It is not a credential |
| Mock data | Includes sample names and emails. They are not accounts |
| Remote execution | The shell runs this bundle in the shell origin. A substituted `remoteEntry.js` is the shell's supply-chain problem; the manifest carries its SRI hash |

## Decisions

Recorded in [docs/architecture/adr/](docs/architecture/adr). In short:

| Decision | Why |
|---|---|
| The shell draws the frame; the remote draws only the page | One header, one user menu, one sign-out, one theme |
| `/drafting/*` plus workspace basename | The shell's `/t/<slug>` prefix is applied once |
| C9–C11 in this remote | Matches product ownership; Tender stays in `mfe-tender` |
| AI streams behind a port, fixture by default, real adapter by flag ([ADR 0007](docs/architecture/adr/0007-ai-streams-behind-a-port.md)) | The UI is built against R&G's real frames before R&G is deployed, and production cannot show scripted results by accident |
| Entities use R&G's vocabularies ([ADR 0009](docs/architecture/adr/0009-entities-follow-the-rg-contract.md)) | One four-value evidence tier, eight run statuses and five section states; a source is ranked, not graded |
| Writes need `use:ai-drafting` ([ADR 0008](docs/architecture/adr/0008-use-ai-drafting-access.md)) | A preparator is a plain member; web-shell `v0.7.1` grants it to every role |
| Evidence badge above content | The tier is visible before draft text on review and approval |
| Server state through TanStack Query; the rest of the client stack stays the SDK ([ADR 0001](docs/architecture/adr/0001-platform-sdk-is-the-client-stack.md)) | `mfe-tender` and `mfe-dashboard` do the same; web-shell exempts only itself |
| Layer rule held by a scan test, not `arch-lint` ([ADR 0010](docs/architecture/adr/0010-test-layers-and-layer-scan.md)) | A wrong import fails CI today |
| Coverage script instead of a Vitest threshold | Same gate the shell and dashboard use, overridable with `COVERAGE_THRESHOLD` |

## Documentation

[docs/README.md](docs/README.md) indexes the LLD, the ADRs, the pipeline map and the runbooks.
