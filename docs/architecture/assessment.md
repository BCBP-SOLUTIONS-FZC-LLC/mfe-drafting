# Architecture assessment — mfe-drafting

Assessment against the Frontend Architecture Constitution v1.0. The refactor in this tree moves drafting onto that structure and keeps the existing screens, routes, and session behaviour.

## 1. Assessment

Drafting is one bounded context (`drafting`) inside the portal domain. It owns its pages, use cases, section rules, repository contract, and session state. It does not import tender, contract, or IAM business rules. Authentication, navigation between remotes, and runtime configuration stay with the shell and the platform SDK.

The remote builds once with Rsbuild and reads `/config/runtime.json` at startup. Module Federation exposes `./App` from `src/app/App.tsx`. The shell still mounts that module. Props stay `userLabel?` and `onLogout?`.

| Layer | Where it lives now | What it does |
|---|---|---|
| Bootstrap | `src/app` | Standalone start, routes, layout, dependency composition, i18n registration |
| Presentation | `src/presentation` | Pages, chrome, dialogs, theme on the document, data hooks |
| Application | `src/application` | Query and command use cases, telemetry port |
| Domain | `src/domain` | Section entities, version and comment rules, `DraftingRepository` |
| Infrastructure | `src/infrastructure` | Fixture repository, metrics, theme storage, runtime config, sign-in redirect |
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

- Server state, client state, i18n, auth, and metrics go through `@bcbp-solutions-fzc-llc/frontend-sdk` 1.0.0-alpha.12. This remote does not add TanStack Query, Zustand, or i18next beside the SDK.
- Tests stay in `test/`, not `src/tests`.
- There is no drafting HTTP API. The fixture repository is the session store. A reload restores the fixtures.
- `platform-design-system` is not published to this repo. Buttons, dialogs, and panels stay local.
- Screen copy is in the English catalog. Fixture bodies stay domain data. A second locale is not loaded yet; `t()` falls back to English.
- Playwright is not in this repo. Critical journeys are covered by Vitest and React Testing Library in `test/e2e`.
- The CI workflow runs lint, `tsc --noEmit`, and `npm run test:ci`, which enforces the 95% coverage gate. It does not publish an image.
- Production shell manifest is still empty. Local shell config points at `http://localhost:5004/remoteEntry.js`.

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
| `src/layouts/AppShellLayout.tsx` | `src/app/layouts/AppShellLayout.tsx` |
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
5. Add Playwright for login (shell), create/save section, outline approval, and approve-and-sign once the shell and API are available in CI.
6. Domain rules are at 100% line, branch, and function coverage. Application use cases are covered by `test/unit/application/draftingUseCases.test.ts`. Screen journeys cover the layout and page actions, including not-found pages, a save the session cannot apply, a workspace slug in the URL, and view-only access. The suite is 9 files and 62 tests. Coverage is statements 99.35% (765/770), branches 95.3% (426/447), functions 99.39% (331/333), and lines 100% (684/684). CI runs the 95% gate. What remains are branches the live session never takes: a missing runtime object, the production fallback environment, and an Ask AI chunk past the end of the stream.

## 7. Decisions

ADRs:

- [0001 — Platform SDK is the approved client stack](adr/0001-platform-sdk-is-the-client-stack.md)
- [0002 — Tests stay in `test/`](adr/0002-tests-stay-outside-src.md)
- [0003 — Fixture repository until a drafting API exists](adr/0003-fixture-repository.md)
- [0004 — Writes use the existing `update:tender` grant](adr/0004-update-tender-grant.md)
- [0005 — Local UI primitives until the design system is published](adr/0005-local-ui-primitives.md)
- [0006 — CI runs lint, typecheck, and Vitest](adr/0006-ci-scope.md)

## Behaviour preserved

Routes, workspace basename, standalone redirect, shell props, step-up, `update:tender` write gating, version conflict, distinct section fixtures, unknown-id not-found states, and the Tier 3 metric names are unchanged. The exposed module is still `./App`.
