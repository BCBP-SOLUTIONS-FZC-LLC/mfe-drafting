# Changelog

All notable changes to this remote are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html) as described in [VERSIONING.md](VERSIONING.md).

Nothing is tagged yet. `package.json` `version` is `0.0.0`. Everything that is true of the tree today is listed under `[Unreleased]`. The first Git tag will move those notes into a dated `## [X.Y.Z]` section. Pull requests that change `src/`, dependencies, the Dockerfile, or nginx config should add a line under `[Unreleased]`.

## [Unreleased]

### Added

- A mock Retrieval & Generation API for the local stack: `scripts/mock-rg-api.mjs` (plain Node, in memory, the fixtures' ids) serves runs and their actions, artefacts and versions, section text, sources, search, users, the stream ticket and the three AI streams (the prompt picks the case: quota, missing input, error frame, drop, refusal, supported, fact conflict). `docker-compose.yml` runs it as `mock-rg` behind the gateway, with `config/runtime.compose.json` turning `drafting.ai.live` on, so the page reads it through the real adapters. `test/unit/mock` passes every response through the adapters' own mappers.
- `docker-compose.yml` and `dev/envoy/envoy.yaml`: the production image behind a local Envoy gateway (`envoyproxy/envoy:v1.34.1`, as in mfe-tender and mfe-operator) on loopback port 18084. `/api/*` goes to the mock Retrieval & Generation (SSE verified frame by frame, no overall timeout, 120 s idle), `/otel/*` answers 204, everything else goes to the image. Read-only filesystem, no capabilities, `config/runtime.local.json` mounted as the runtime config, a `/healthz` healthcheck.
- Test layers modelled on web-shell: architecture guards (`layer-rules`, `no-sdk-duplicates`, `i18n-catalog`), axe accessibility over every screen (`test/integration`), the shell-link and manifest-entry contract (`test/contract`), nginx image smoke (`test/smoke`) and a Chromium/Firefox/WebKit suite under the image's headers (`test/browser`).

- LLM screens from the LLM Product and Screen Spec v0.6.1 and `llm_swagger/`, all on fixture adapters until `drafting.ai.live` is on:
  - **C18 Ask and search** at `/drafting/ask` and `/drafting/tenders/:tenderId/ask`: R-2 answers with badge-first verdicts, refusal card, clickable citations, in-memory history and "Copy with citations"; R-1 search with degraded (206), insufficient and refinement (`prior_refinement`) states.
  - **C9c Generated versions and evidence** at `/drafting/tenders/:tenderId/sections/:sectionRef/versions`: A-2 list, A-3 detail, A-9 text with a word diff against the previous section version. **C10** shows the evidence roll-up (lowest section named; any Not graded section makes it Not graded).
  - **C9 Section workspace and C9a drawer** now at `/drafting/tenders/:tenderId/sections/:sectionRef` (the old `sections/:sectionId` redirects): evidence header from A-3, "Drafted by AI", flagged and archived states, "A newer AI version exists", regenerate with `review_context`, fact-conflict dialog (A-7), Extract hidden, counters and scope chips that send collection types.
  - **C11 Generation run and C11a Outline review** at `/drafting/tenders/:tenderId/generations/:generationId` (the old `generate/:jobId` redirects): W-2 polling (5 s / 30 s), W-3/W-4/W-5/W-7 and A-5 actions, Workflow Stream Gateway events behind the new flag `drafting.run.events` (default off; the `llm.<Type>` prefix is assumed, LLM-FE-Q14).
  - Shared: artefact reads A-1 to A-4 and A-9 with a session cache, IAM `users:batch` display names (sent as `/users%3Abatch`, as mfe-admin does), one error table keyed on `errorCode` with "Copy details", and the evidence badge (fraction popover), quality, eligibility and refusal components. Messages are split into one catalog per screen group.
- Still blocked on Tender (no Swagger): Section and Deliverable reads, the Section draft write, comments, Domain Profile labels and outline skeletons, "Start again" (W-1) and the C8 pre-flight. These stay on the fixture repository.

### Changed

- Reads retry once after a fault that may pass (a network error or a 5xx), never after a 4xx answer (`createQueryClient`). The query cache is emptied when the workspace in the URL changes without the remote remounting (`WorkspaceCacheGuard`), so a draft read in one workspace is never shown in another.
- CI follows mfe-tender: a `browser` job (Playwright's image, Chromium, Firefox and WebKit, gating push and in the PR summary), the smoke suite run against the built image from `smoke-tests.sh`, and Node 26 everywhere (`.nvmrc`, the workflows, and the Dockerfile builder `node:26-bookworm` pinned to its current digest, replacing the non-LTS `node:25`).
- The telemetry port uses the SDK's `Span` and `Tracer` types instead of a local copy of the span interface. `assessment.md` records three more places checked against the SDK and kept on purpose (frame parsing, the in-flight replay wait, the gateway envelope).
- Brought over web-shell's remaining quality tooling: `.dependency-cruiser.cjs` with `npm run arch-lint` (and `test/unit/arch-lint.test.ts`), `tsconfig.test.json` with `npm run typecheck` (the first run found 21 type errors in tests, now fixed; `test/fixtures/api.ts` types async `mockApi` handlers), `test/unit/hardcoded-text.test.ts`, `.github/scripts/bundle-budget.mjs` (`npm run budget`) and `docs/architecture/adr/README.md`. `validate-quality` runs `arch-lint` and `typecheck`; `validate-test` runs the budget. `dependency-cruiser` is a new dev dependency.
- Reuse of the platform SDK: the character counters use `formatNumber` (not `toLocaleString('en')`), and idempotency keys use `newRequestId` (not `crypto.randomUUID`). `no-sdk-duplicates` also fails on `Intl.*Format`, `toLocale*String`, `crypto.randomUUID`, own online detection and own token or request-id headers.
- Logs, metrics and traces all go through the platform SDK, behind the `DraftingTelemetry` port: it gains `log` and `span`. New spans `drafting.screen.load`, `drafting.run.read`, `drafting.search` and `drafting.ai.stream`; three swallowed read failures are now logged; the presentation layer no longer imports the SDK logger. A test fails on `console`, `@opentelemetry/*` or an SDK telemetry import outside `infrastructure`. See `docs/observability/logs-and-traces.md`.
- Metrics: `portal_drafting_screen_loads_total` and `portal_drafting_screen_load_duration_seconds` also cover the C11 run read (`screen="run"`, polling counts as `refresh`), R-1 search (`search`) and the C9c artefact read (`versions`). No new metric name; the label value set grows from 6 to 9 screens. `docs/observability/metrics.md` is updated.
- Server state is read through TanStack Query (`@tanstack/react-query`), as `mfe-tender` and `mfe-dashboard` do: `useAsync` and `useLoadable` are queries, one `QueryClient` per mount. Behaviour is unchanged; call sites that read the same thing now share a fetch. ADR 0001 is amended.
- Docs name web-shell `0.8.1` as the current shell (SDK still `1.0.0-alpha.12`). Writes still need `0.7.1`+; the quota notice's Buy tokens and Upgrade buttons need `0.8.0`+, which grants `manage:subscription` and `change:plan`.

- R-3 and A-6 pass `firstByteTimeoutMs: 45_000` (R&G's stream deadline is 40 s, above the SDK's 35 s default); R-2 keeps the default.
- A replayed verdict's text is read with A-9 from the verdict's `section_version_no` (never from the artefact `version_no`), for R-3 and A-6 alike; the A-6 guard is gone. **Until R&G deploys `section_version_no` the read is skipped**, so the verdict has no text to show, on every route. An R-2 answer has no section ref here and stays unread.
- The verdict maps `citation_map` (marker to chunk id; absent for older versions; the markers it enables are clickable, see C9b below). An A-6 verdict with no `version_no` shows "Section version {n}".
- Fixture scenarios `secondDraft` (section number differs from the artefact version) and `noCitationMap`; the scripted regenerate is an A-6 verdict (`version_no` absent, section version 3, `prior_section_version_id`).

- `QuotaNotice`: the Buy tokens and Upgrade links carry `?from=ai-quota`; the reset date is read from Commercial UM-T1 `period.end` (`GET /v1/tenants/:id/usage`), with the UTC month start only as a fallback (members, who cannot read UM-T1, get no call and no date); Upgrade shows only with `change:plan` (Buy tokens stays on `manage:subscription`).

- Writing needs `use:ai-drafting` only; the `update:tender` fallback is removed (web-shell v0.7.1 grants it to every role). **Deploy only with web-shell v0.7.1 or later**: on v0.7.0 or earlier nobody can write.

- Dependency bumps in one change: image builder `node:25-bookworm`, runtime `nginx-unprivileged:1.31-alpine`, `github/codeql-action` 4.39.7.

### Fixed

- Section workspace: the centre column was a second `<main>` inside the page's; it is a `<div>`, and the two side `<aside>`s are labelled.
- A replayed regeneration no longer calls A-9 with the artefact version number (A-9 wants the section version); it shows "nothing to insert" until R&G puts the section version on the verdict.
- Image: `apk upgrade` on the pinned nginx base so the Trivy gate passes (pcre2, busybox, libtiff, zlib had fixes the base lacked).

### Added

- C9b "Why these sources" at `/drafting/sources/:retrievalSetId` (`?chunk=` highlights a row), and clickable citation markers in the Ask AI drawer. Reads R-5 `GET /v1/retrieval-sets/:id` through a new `RetrievalSets` port (fixture by default, the SDK client when `drafting.ai.live` is on), cached per session. After the verdict a `[c-NN]` marker opens its source when R&G sends `citation_map` (inert without it); verified claims open their (corrected) chunks either way; a missing, purged or unreadable source shows its own state. `SourceCard` and `SourceList` are reusable. New screen label `sources` on the screen-load metrics. Closes LLD open item #7. R-5 is not deployed yet.
- CI and release pipeline, modelled on `mfe-operator`: `ci.yml`, `validate-test`, `validate-quality`, `validate-dependencies` (OWASP), `changelog-check`, `release.yml`, the scripts they call, CODEOWNERS, Dependabot, issue and PR templates, `.trivyignore`, `.gitattributes`.

### Documentation

- README, ARCHITECTURE, CONTRIBUTING, the LLD, `test/README.md`, `.claude/` guidance and the docs indexes follow the new test layers, TanStack Query, the telemetry port (logs, metrics, traces through the SDK only), the SDK-reuse guards and ADR 0010, in the shape of web-shell's docs: a recipe per kind of change, the tests that protect the contract, and what runs in CI and what runs locally.
- Added the low-level design (`docs/lld`) and the `.claude/` guidance folder. README, ARCHITECTURE, the diagrams, the assessment, test README, CONTRIBUTING and VERSIONING now match the code: `./App` takes no props, the shell draws the frame, the AI streams and the `drafting.ai.live` flag, ADRs 0007–0009 (0004 superseded).

### Changed

- Entities re-shaped to the R&G contract (LLM spec C-4, C-5, C-7, C-9): evidence is one tier (`SUPPORTED`, `PARTIAL`, `INSUFFICIENT`, `NOT_COMPUTED`) instead of letter grades, and a source shows its rank, not a grade. A generation run has the eight run statuses and failure reasons, its sections the five generation states (`gap` and `failed` included, plus "flagged for review"), and its outline is `{ref, type}[]` with a version and gate expiry. The dashboard, overview, workspace and approval screens show them; a run status and a section state are never shown on the same chip as an evidence tier.
- Writes are gated on `use:ai-drafting` and a workspace that is not read-only. `update:tender` still counts until web-shell grants `use:ai-drafting` (remove that fallback then).
- Platform SDK, webpack-preset and eslint-plugin moved to `1.0.0-alpha.12`, the version web-shell is on. Dev dependencies patched (`npm audit`: 0). `dist/` is no longer tracked.

### Added

- AI streams (R-2 answers, R-3 section drafts, A-6 regenerate) behind a `GenerationStream` port, with the requests in R&G's wire shape (snake_case, `tender_section_ref`, `scope.collection_types`, `base_version_id`) and the real verdict (`claim_ordinal` citations, groundedness counts, completeness, eligibility). Adapters: a fixture that scripts every case (`?aiCase=<scenario>`, standalone only) and `httpGenerationStream` over `ApiClient.stream()`; the runtime flag `drafting.ai.live` (default off) chooses per call. A state machine handles one stream per Section, an idempotency key per intent, replay with backoff after a drop (the stored text is then read with A-9, never the partial text), Stop, and fact-conflict resolution (A-7). The Ask AI drawer shows the tier badge first, the verdict detail, the disclaimer and refusal reason, needs an explicit acknowledgement to insert a not-graded or insufficient result, offers Insert and Replace (both store the artefact provenance on the section) and Regenerate, validates the instruction and sources, and announces phases to screen readers. New metric `portal_drafting_generations_total`.
- `drafting.ai.live` is off until R&G is deployed with a Model Gateway and Tender's Section reads replace the fixture `tenderId` / `tenderSectionRef` / `sectionType`.
- Module Federation remote `drafting` exposing `./App` (`remoteEntry.js`). React, React DOM, and the platform SDK are strict singletons from the shell. Built with Rsbuild.
- Drafting screens C9–C11 at `/drafting/*` (workspace basename `/t/<slug>`), with fixture data in `src/infrastructure/fixtures/snapshot.ts`:
  - C9 section workspace (draft/review), unsupported claims, gap markers, stale version conflict
  - C9a Ask AI drawer (draft/improve/question/extract, streaming, verified insert, quota exhausted)
  - C10 approve & sign (evidence score, PDF preview mock, MFA, approval invalidation)
  - C11 automated generation (outline approval, progress, section cards, suspended quota)
- Host contract: optional `userLabel` and `onLogout`. Without `onLogout`, logout navigates to `auth.signInUrl` from `/config/runtime.json`.
- Standalone routing on port **5004**: `/` and unknown paths redirect to `/drafting`. The router basename is the SDK workspace prefix when the URL is already `/t/<slug>/…`. In-app links are `/drafting/…`. Dashboard and Tenders use SDK `navigate`. Each screen sets its route template with `useRouteTemplate`.
- Theme stored through the SDK `storage('drafting')` keys `appTheme` and `themeMode` (Aura light/dark plus daisyUI themes). Standalone mode does not persist a theme before sign-in.
- Unprivileged nginx image on port **8080** (`GET /healthz` returns `ok`, `remoteEntry.js` is not cached, `/assets/` is immutable). Logout is runtime config, not a build arg.
- Tier 3 metrics `portal_drafting_screen_loads_total`, `portal_drafting_screen_load_duration_seconds`, `portal_drafting_step_up_requests_total`, `portal_drafting_step_up_results_total` and `portal_drafting_actions_total`, recorded through the SDK. Inventory, proposed alerts and the runbook are in [docs/observability/metrics.md](docs/observability/metrics.md). `test/unit/metrics` checks them against the observability standard.
- Session store for section edits, outline approval and signatures. Unknown ids are not found. Writes require `update:tender` (the shell's tender_admin and tenant_admin grant) and are refused while the tenant is read-only.
- User-facing screen copy is in `src/app/configuration/locales/en.json` and read with `useT`. Fixture text (headings, comments, sources, job titles) stays domain data.
- Use-case and repository contract tests cover every drafting command, aborted reads, theme storage, the workspace basename, and sign-in navigation. Domain rules stay at full coverage.
- Screen journeys cover section edits, the version-conflict merge, Ask AI quota and insert, overview search, notifications, the sidebar and theme menus, generation quota, MFA cancel, and shell step-up.
- Standalone startup covers a missing runtime file, a loaded config, and a failed identity setup. Standalone logout, the layout's own logout, a finished generation job, a failed step-up, and an empty overview are covered.
- Clean Architecture layout: `src/app`, `src/presentation`, `src/application`, `src/domain`, `src/infrastructure`, `src/shared`. Pages call use cases. The fixture repository implements `DraftingRepository`. Assessment and ADRs are in [docs/architecture/assessment.md](docs/architecture/assessment.md). The exposed module is still `./App` (`src/app/App.tsx`).
- GitHub Actions workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs lint, the typecheck and `npm run test:ci`.
- Tests under `test/unit` and `test/e2e`. `npm run test:ci` runs coverage and the 95% gate (`.github/scripts/coverage-gate.mjs`). GitHub Actions runs that gate.
- Pre-commit hook (`.githooks/pre-commit`, installed with `npm run hooks:install`).
- Operator docs: this changelog, [README.md](README.md), [VERSIONING.md](VERSIONING.md), [CONTRIBUTING.md](CONTRIBUTING.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [docs/](docs/README.md).

### Known gaps

- Drafting data lives in a session store seeded from fixtures. A reload starts from the fixtures again. There is no drafting API in this repo. The shell owns sign-in.
- Image publish and the vulnerability scan are still the dashboard pipeline. This repo's workflow runs lint, the typecheck, and `npm run test:ci`.
- Host loads this remote from the shell's remote manifest (`drafting` → `remoteEntry.js`). The shell route is `/drafting/*` under basename `/t/<slug>`.
- Statement coverage is 99.35%, branch coverage is 95.3%, function coverage is 99.39%, and line coverage is 100%. `npm run test:ci` passes the 95% gate.
- Pre-v1: the contract in [VERSIONING.md](VERSIONING.md) is descriptive until the first tag.

### Current architecture notes

- Image (planned): `ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting`, `linux/amd64`, listen 8080, `USER 101`.
- Bases (digest-pinned): `node:22-bookworm` and `nginxinc/nginx-unprivileged:1.27-alpine`.
- The shell loads this remote. This remote does not load other remotes.
