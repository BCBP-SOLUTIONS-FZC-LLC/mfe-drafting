# Architecture

The narrative with diagrams is [`ARCHITECTURE.md`](../ARCHITECTURE.md); the contract, the stream and the open items are in the [LLD](../docs/lld/mfe-drafting-lld.md). This file is the map.

## Repository Layout

```
mfe-drafting/
├── src/
│   ├── app/                       composition root
│   │   ├── App.tsx                ./App (no props), DependenciesProvider, embedded or standalone router
│   │   ├── bootstrap/             main.tsx (standalone entry), remote.ts (placeholder entry)
│   │   ├── layouts/PageLayout.tsx the page outlet + error boundary (the shell draws the frame)
│   │   ├── routes/DraftingRoutes.tsx  routes, workspaceBasename()
│   │   ├── providers/dependencies.ts  use cases, telemetry, AI adapters (fixture or real by flag)
│   │   ├── configuration/         i18n.ts, locales/en.json
│   │   └── styles/index.css       Tailwind entry only; tokens and components come from the shell's CSS
│   ├── presentation/
│   │   ├── pages/                 DraftingHomePage, SectionWorkspacePage, ApproveSignPage, GenerationDashboardPage, SourcesPage
│   │   ├── components/drafting/   AskAiDrawer, SourcePanel, Sources (SourceCard, SourceList), QuotaNotice, DraftingDialog, LoadState, ui.tsx (EvidenceTierBadge, buttons, panels)
│   │   ├── features/              useDraftingData, useLoadable, useDraftingAccess, useGenerationSession
│   │   ├── theme/themeMode.ts     showAppTheme (standalone)
│   │   └── dependencies.tsx       injected contracts, useDependencies()
│   ├── application/
│   │   ├── use-cases/             drafting.ts (queries, commands), generation.ts (GenerationSession), retrievalSets.ts (RetrievalSetCache)
│   │   └── ports/                 generationStream.ts, artefactContent.ts, retrievalSets.ts, telemetry.ts
│   ├── domain/
│   │   ├── entities/              drafting.ts (sections, approvals, runs, vocabularies), generation.ts (the AI contract), sources.ts (a retrieval set)
│   │   ├── rules/section.ts       version conflict, comment feed
│   │   └── repositories/index.ts  DraftingRepository
│   ├── infrastructure/
│   │   ├── api/generationStream.http.ts   real AI adapter + A-9 reader (snakeize / camelize)
│   │   ├── api/retrievalSets.http.ts      R-5 reader (refuses a wrong shape)
│   │   ├── fixtures/              snapshot.ts, draftingRepository.ts, generationStream.ts (scripted cases, flag switch), retrievalSets.ts (R-5 sets)
│   │   ├── telemetry/             metrics.ts (the only meter), logs.ts, traces.ts: all through the SDK
│   │   └── storage/, configuration/standalone.ts, auth/signIn.ts
│   └── shared/                    constants/app.ts (APP_ID), hooks/ (useDismiss, useFocusTrap), ui/themes.ts
├── test/
│   ├── setup.ts                   fresh createTestPlatform per test, session reset
│   ├── fixtures/platform.ts       startPlatform(), EDITOR grants
│   ├── unit/                      app, application, domain, infrastructure, metrics, presentation, shared (+ main, draftingStore); layer-rules, no-sdk-duplicates, i18n-catalog
│   ├── integration/ contract/     axe on every screen; the shell's links and the manifest entry
│   ├── smoke/ browser/            the nginx image; Playwright in three engines (not part of npm test)
│   └── e2e/                       app-flows, ask-ai, generation-states
├── docs/
│   ├── lld/mfe-drafting-lld.md
│   ├── architecture/              assessment.md, adr/0001–0009, mermaid/ (5 diagram sources, embedded in ARCHITECTURE.md)
│   ├── observability/metrics.md, logs-and-traces.md
│   ├── pipeline/                  the intended CI and release map (only ci.yml exists)
│   └── runbook-*.md
├── public/                        standalone only: logos, config/runtime.json (default SDK runtime config)
├── config/                        remote-manifest-entry.mjs (post-build SRI entry), runtime.local.json (dev server)
├── nginx/default.conf, Dockerfile
├── rsbuild.config.ts              environments: remote (pluginPlatform drafting) and standalone
├── vitest.config.ts               happy-dom; test/**; coverage on src/
├── eslint.config.js               @bcbp-solutions-fzc-llc/eslint-plugin + React hooks
├── .githooks/pre-commit, scripts/install-hooks.mjs
└── .github/                       workflows/ci.yml, scripts/coverage-gate.mjs
```

## Layers

`app` (composition root) → `presentation` → `application` → `domain`; `infrastructure` implements the domain's repository contract and the application's ports; `shared` depends on nothing of ours. Presentation never imports infrastructure. Nothing in `src/` imports from `test/`.

## The AI stream, in one picture

`AskAiDrawer` → `useGenerationSession` → `GenerationSession` (state machine) → `GenerationStream` / `ArtefactContent` ports → `switchedGenerationStream` → fixture adapter (flag off) or `httpGenerationStream` over `ApiClient.stream()` (flag `drafting.ai.live` on). The flag is read per call. See [`ARCHITECTURE.md`](../ARCHITECTURE.md#ai-streams).

## The SDK Map

| Subpath | Used for |
|---|---|
| `/react` | `useApi`, `useT`, `useHasPermission`, `useReadOnly`, `useStepUp`, `useWorkspace`, `useRouteTemplate`, `MFEErrorBoundary` |
| `/http` | `createApiClient` (the real AI adapter), `ApiClient.stream()` |
| `/problem` | `ProblemError`, `NetworkError`, `isProblemError`, `parseProblemBody` |
| `/flags` | `getFlag('drafting.ai.live', false)` |
| `/i18n`, `/nav`, `/auth`, `/config` | `registerNamespace`, `formatDate`, `navigate`, `slugFromPath`, `tryGetConfig` / `loadRuntimeConfig` |
| `/metrics`, `/logging`, `/tracing` | `getServiceMeter`, `getLogger`, `getTracer` / `withSpan`: only in `src/infrastructure/telemetry` and the HTTP adapters; everything else uses `DraftingTelemetry` |
| `/storage` | theme keys under `storage('drafting')` |
| `/testing` | `createTestPlatform`, `mockApi`, `mockProblem`, `mockSse` |

## Build Environments

`rsbuild.config.ts` builds two environments into one `dist/`: `remote` (Module Federation, name `drafting`, `remoteEntry.js`, exposes `./App`, SDK and React from the shell) and `standalone` (the page at `/`, SDK bundled, `assetPrefix: '/'`). `npm run build` empties `dist/` first, runs both, then `config/remote-manifest-entry.mjs`.

## Where Things Live

| To change… | Look in |
|---|---|
| A route or the basename | `src/app/routes/DraftingRoutes.tsx`, the LLD §4.4 |
| An AI request body or frame mapping | `src/infrastructure/api/generationStream.http.ts`, `src/domain/entities/generation.ts` |
| A stream rule (keys, replay, Stop, backoff) | `src/application/use-cases/generation.ts` |
| What the drawer shows for a verdict | `src/presentation/components/drafting/AskAiDrawer.tsx` |
| A scripted AI case | `src/infrastructure/fixtures/generationStream.ts` (`SCENARIOS`) |
| A run status, section state or evidence tier | `src/domain/entities/drafting.ts` / `generation.ts`, `en.json` (`generation.*`, `tier.*`), the dashboard page |
| Who may write | `src/presentation/features/useDraftingAccess.ts`, ADR 0008 |
| Fixture sections, runs, approvals | `src/infrastructure/fixtures/snapshot.ts` |
| A metric | `src/infrastructure/telemetry/metrics.ts` and `docs/observability/metrics.md` |
| A log or a span | `DraftingTelemetry` (`log`, `span`), `src/infrastructure/telemetry/logs.ts` / `traces.ts`, and `docs/observability/logs-and-traces.md` |
| A server-state read | A use case, then `useAsync(name, …)` or `useLoadable` (TanStack Query); a distinct `name` per read |
| Which adapter runs | `src/app/providers/dependencies.ts` |
