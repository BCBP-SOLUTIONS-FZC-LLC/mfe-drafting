# Architecture assessment — mfe-drafting

Assessment against the Frontend Architecture Constitution v1.0. The refactor in this tree moves drafting onto that structure and keeps the existing screens, routes, and session behaviour.

## 1. Assessment

Drafting is one bounded context (`drafting`) inside the portal domain. It owns its pages, use cases, section rules, repository contract, and session state. It does not import tender, contract, or IAM business rules. Authentication, navigation between remotes, and runtime configuration stay with the shell and the platform SDK.

The remote builds once with Rsbuild and reads `/config/runtime.json` at startup. Module Federation exposes `./App` from `src/app/App.tsx`. The shell mounts that module and draws the frame; `./App` takes no props.

| Layer | Where it lives now | What it does |
|---|---|---|
| Bootstrap | `src/app` | Standalone start, routes, the page outlet, dependency composition (including the AI adapter switch), i18n registration |
| Presentation | `src/presentation` | Pages, chrome, dialogs, theme on the document, data hooks |
| Application | `src/application` | Query and command use cases, the AI stream state machine, ports (`GenerationStream`, `ArtefactContent`, telemetry) |
| Domain | `src/domain` | Section, run and AI-contract entities, version and comment rules, `DraftingRepository` |
| Infrastructure | `src/infrastructure` | Fixture repository and scripted AI streams, the real AI adapter, metrics, theme storage, runtime config, sign-in redirect |
| Shared | `src/shared` | Hooks, constants, theme ids, outlet context type |

## 2. Violations found, and what changed

| Rule | Before | Now |
|---|---|---|
| Folder structure | Pages, layout, mocks, and the store sat at `src/` | Moved into `app`, `presentation`, `application`, `domain`, `infrastructure`, `shared` |
| Presentation calls fetch or a store module | Pages imported `draftingStore` and the metrics module | Pages call use cases and the telemetry port from `useDependencies()` |
| Domain depends on React or the browser | Types and fixtures were mixed | Entities and rules have no React, fetch, or storage imports |
| Application depends on React | The store was a React-free module, but pages owned the writes | Use case classes take `DraftingRepository` and return its results |
| Infrastructure implements the domain contract | Fixtures were imported by pages | `FixtureDraftingRepository` implements `DraftingRepository` and is bound only in `src/app/providers/dependencies.ts` |

Remaining gaps, recorded in the ADRs:

- Server state uses TanStack Query (`useAsync`, `useLoadable`; ADR 0001 amendment). Client state, i18n, auth, and metrics go through `@bcbp-solutions-fzc-llc/frontend-sdk` 1.0.0-alpha.12. This remote does not add Zustand or i18next beside the SDK: no state is shared between screens, and `useT` is the localisation API.
- Tests stay in `test/`, not `src/tests`.
- There is no drafting HTTP API. The fixture repository is the session store. A reload restores the fixtures. The AI streams have a real adapter behind the flag `drafting.ai.live` (ADR 0007); Tender's Section ids stay fixtures.
- `platform-design-system` is not published to this repo. Buttons, dialogs, and panels stay local.
- Screen copy is in the English catalog. Fixture bodies stay domain data. A second locale is not loaded yet; `t()` falls back to English.
- Critical journeys are covered by Vitest and React Testing Library in `test/e2e`, including every scripted AI case. A Playwright suite (`test/browser`, three engines) checks the production build under the image's headers and the cross-origin remote load; it does not yet drive sign-in, because that needs the shell and an API (ADR 0010).
- The constitution's `commands/`, `queries/`, `services/`, `value-objects/`, `events/`, `federation/` and `widgets/` folders are not created: nothing would live in them (use cases sit in `application/use-cases`, federation in `rsbuild.config.ts` and `src/app/bootstrap/remote.ts`). Add a folder when its first file exists.
- `npm run arch-lint` (dependency-cruiser, `.dependency-cruiser.cjs`) holds the component map in CI, as in web-shell and `mfe-dashboard`; `test/unit/arch-lint.test.ts` proves each rule fires and `test/unit/layer-rules.test.ts` is a second, import-direction scan (ADR 0010).
- CI is the `mfe-operator` pipeline (test with the 95% gate, quality, OWASP, image, Trivy, smoke, publish, release; see `docs/pipeline`). It runs `arch-lint`, the typecheck, the bundle budget, the smoke suite and a three-engine Playwright job (Node 26, as mfe-tender), and has not run on GitHub (billing).
- web-shell `0.8.1` (listed since `0.7.0`) lists the drafting remote and links its sub-menu. A remote built on SDK alpha.12 loads only after that shell is deployed.
- Writes need `use:ai-drafting` (ADR 0008; the `update:tender` fallback is gone).

## 3. Target architecture

```mermaid
flowchart TB
    host["web-shell\nloads remoteEntry.js"]
    bootstrap["src/app\nbootstrap, routes, providers"]
    presentation["src/presentation\npages, features, components"]
    application["src/application\nuse cases and ports"]
    domain["src/domain\nentities, rules, repository contract"]
    infrastructure["src/infrastructure\nfixtures, telemetry, storage, config"]

    host --> bootstrap
    bootstrap --> presentation
    presentation --> application
    application --> domain
    infrastructure --> domain
    infrastructure --> application
```

> Source: `docs/architecture/mermaid/layer-model.mmd`

Presentation does not import fetch, axios, Keycloak, or browser storage. Domain does not import React or TanStack Query. The composition root is the only place that constructs `FixtureDraftingRepository` and `metricsTelemetry`.

## 4. Folder restructuring

| From | To |
|---|---|
| `src/App.tsx` | `src/app/App.tsx` plus `src/app/routes/DraftingRoutes.tsx` |
| `src/layouts/AppShellLayout.tsx` | `src/app/layouts/PageLayout.tsx` (the shell now draws the frame, so the remote keeps only the page outlet) |
| `src/pages/*` | `src/presentation/pages/*` |
| `src/components/*` | `src/presentation/components/*` |
| `src/theme/*` | `src/presentation/theme/*` and `src/shared/ui/themes.ts` |
| `src/types/drafting.ts` | `src/domain/entities/drafting.ts` |
| `src/mocks/drafting.ts` | `src/infrastructure/fixtures/snapshot.ts` |
| `src/features/draftingStore.ts` | `src/domain/repositories`, `src/domain/rules/section.ts`, `src/infrastructure/fixtures/draftingRepository.ts`, `src/application/use-cases/drafting.ts` |
| `src/features/useDraftingData.ts` | `src/presentation/features/useDraftingData.ts` |
| `src/index.css` | `src/app/styles/index.css` |

`rsbuild.config.ts` exposes `./src/app/App.tsx`. The standalone entry remains `src/app/bootstrap/main.tsx`.

## 5. Dependency cleanup

- Pages no longer import a store or `recordAction`. Commands go through use cases. Metrics go through `DraftingTelemetry`.
- Metric label types live on the application port. `src/infrastructure/telemetry/metrics.ts` implements that port and still exports `METRICS` for the inventory test.
- Theme storage stays in `src/infrastructure/storage/themePreference.ts`. `themeMode.ts` only updates the document.
- The session is one `draftingSession()` for the page load, so `resetDraftingSession()` in tests and the mounted app share state.
- A later HTTP repository replaces the fixture class inside `createDependencies`. Pages and use cases stay as they are.

## 6. Migration roadmap

1. Done in this change: layers, use cases, composition root, session repository, import repairs, and the existing Vitest journeys.
2. When a drafting API exists: add `TenderApi`-style `DraftingApiRepository` in `src/infrastructure/api` and pass it from `createDependencies`. Keep the fixture class for tests.
3. When `platform-design-system` is published: replace local button, dialog, and panel primitives. Keep drafting-specific layout.
4. Done: screen copy is in `src/app/configuration/locales/en.json` and pages call `useT`. Fixture bodies (section headings, comments, source quotes, job titles) stay domain data. The English catalog values match the sentences the screen tests assert.
5. Done: Playwright on the production build (ADR 0010). Next: login (shell), create/save section, outline approval, and approve-and-sign once the shell and API are available in CI.
6. Coverage: 54 files and 668 tests (Vitest); statements 98.8%, branches 96.2%, functions 98.4%, lines 99.3%. CI runs the 95% gate. Domain rules, the stream state machine and both AI adapters have their own tests; the screens are covered by journeys in `test/e2e` and axe in `test/integration`.
7. Done: the AI streams behind a port (ADR 0007) and the entity re-shape (ADR 0009).
8. Next: wire the real adapter in an environment (needs R&G deployed and Tender's Section reads), and add the image, scan and release workflows.

## 7. Decisions

ADRs:

- [0001 — Platform SDK is the approved client stack](adr/0001-platform-sdk-is-the-client-stack.md)
- [0002 — Tests stay in `test/`](adr/0002-tests-stay-outside-src.md)
- [0003 — Fixture repository until a drafting API exists](adr/0003-fixture-repository.md)
- [0004 — Writes use the existing `update:tender` grant](adr/0004-update-tender-grant.md) (superseded by 0008)
- [0005 — Local UI primitives until the design system is published](adr/0005-local-ui-primitives.md)
- [0006 — CI runs lint, typecheck, and Vitest](adr/0006-ci-scope.md)
- [0007 — AI streams behind a port, fixture by default, real adapter by flag](adr/0007-ai-streams-behind-a-port.md)
- [0008 — Writes need `use:ai-drafting`](adr/0008-use-ai-drafting-access.md) (supersedes 0004)
- [0009 — Entities follow the Retrieval & Generation contract](adr/0009-entities-follow-the-rg-contract.md)
- [0010 — Test layers like web-shell, `arch-lint` and an import scan](adr/0010-test-layers-and-layer-scan.md)

## Audit (2026-12-19)

Checked against the constitution's rules: no `fetch`, axios or `XMLHttpRequest` in `src/`; no browser storage outside `infrastructure`; no hosts in `src/` except the fixture problem-type URIs; no hard-coded JSX text; every layer import points the right way (`layer-rules`); `./App` takes no props. The one real violation found was a second `<main>` and unlabelled landmarks on the section workspace (accessibility); it is fixed. One open defect: white on `#8b5cf6` (the approval link) is below 4.5:1.

## SDK reuse audit (2026-12-19)

Checked every SDK public export against `src/`. Two reimplementations were found and replaced (`toLocaleString` counters → `formatNumber`; `crypto.randomUUID` idempotency keys → `newRequestId`), and a test now guards them. What stays local, and why:

| Local code | SDK has | Why it stays |
|---|---|---|
| `describeProblem` (`problemMessages.ts`) | `problemMessage` | The SDK maps platform and gateway problems from the shell's catalogue; this maps R&G's `errorCode`s to drafting's own wording and actions (LLM-UX rules) |
| `useDismiss`, `useFocusTrap` | none | No SDK equivalent |
| `useNow`, `useRefetchOnFocus`, `useRun` polling | `useAppUpdate` (version polling only) | Different job |
| `camelize` / `snakeize` in the AI adapter | none | The wire-format mapping is R&G's contract |
| `goToSignIn` (`window.location.assign`) | `navigate` | `navigate` moves inside the shell's router; sign-in is another application |
| Draft and verdict frame parsing in `generationStream.http.ts` | `jsonFrames` | `jsonFrames` parses every frame, so an unknown or non-JSON event (which this adapter ignores) or an `error` frame (whose raw text `parseProblemBody` needs) would throw. Only `draft` and `verdict` are parsed, and a bad frame is not quoted in logs, as the SDK does |
| `GenerationSession` replay wait (2, 4, 8 s) | `ApiClient` retries | The SDK retries transient statuses; this waits while an idempotent request is still *in flight* on the server (a 409 the SDK does not retry), as the R&G contract says |
| `toRunEvent` (gateway envelope) | `openEventStream` | The SDK owns the ticket, reconnect, backoff and `last_event_id`; only the platform envelope is read here |
| `useAsync`, `useLoadable` | `useApi` | Replaced by TanStack Query (ADR 0001 amendment); `useApi` is no longer used here |

Open question for platform-reactcommon: a 401/403 gateway deny code on an R&G call reads here as INTERNAL_ERROR (no mapping in `KNOWN`); the SDK's `gatewayDenyCode` and `problemMessage` could name it.

## Behaviour preserved

Routes, workspace basename, standalone redirect, step-up, version conflict, distinct section fixtures, unknown-id not-found states, and the existing Tier 3 metric names are unchanged. Since this assessment: the shell draws the frame, so `./App` takes no props and no `userLabel` / `onLogout`; write gating moved to `use:ai-drafting`; `portal_drafting_generations_total` was added. The exposed module is still `./App`.
