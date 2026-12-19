# mfe-drafting — Low-Level Design

## Tender Management SaaS Platform — Drafting Remote (`drafting`)

| Field | Value |
|---|---|
| **Repository** | `mfe-drafting` (`main`; PR #2 initial remote, #8 quota notice, #10 section version number and citation map) |
| **Remote name** | `drafting`, container `__platform_mfe_drafting`, exposes `./App` |
| **Shell** | web-shell `0.8.1` (minimum `0.7.1` for writes, `0.8.0` for the quota notice's billing buttons), mounts `./App` at `/t/<slug>/drafting/*` |
| **Platform packages** | `@bcbp-solutions-fzc-llc/frontend-sdk`, `webpack-preset`, `eslint-plugin` `1.0.0-alpha.12` (exact) |
| **Product source** | LLM Product and Screen Specification v0.2 (`llm-product-screen-spec.md`) |
| **Status** | Pre-release (`0.0.0`). Data is fixtures. AI streams: fixture by default, real adapter behind a flag |

### Revision history

| Date | Change |
|---|---|
| 2026-12-18 | First LLD. Covers SDK alpha.12, the AI streams (port, adapters, state machine, drawer), the entity re-shape to the R&G contract (C-4, C-5, C-9) and the access rule (C-7) |

## Table of contents

1. [Document overview](#1-document-overview)
2. [Responsibilities and boundaries](#2-responsibilities-and-boundaries)
3. [Architecture and source layout](#3-architecture-and-source-layout)
4. [Runtime contract with the shell](#4-runtime-contract-with-the-shell)
5. [Platform SDK usage](#5-platform-sdk-usage)
6. [Domain model](#6-domain-model)
7. [Key flows](#7-key-flows)
8. [The AI stream contract](#8-the-ai-stream-contract)
9. [Access](#9-access)
10. [Observability](#10-observability)
11. [Failure handling](#11-failure-handling)
12. [Testing](#12-testing)
13. [Build, image and CI](#13-build-image-and-ci)
14. [Security](#14-security)
15. [Open items](#15-open-items)

## 1. Document overview

`mfe-drafting` is the Module Federation remote for section drafting (C9), AI assist (C9a), approve and sign (C10) and automated generation of a Deliverable (C11). web-shell loads `remoteEntry.js` with the SDK's `loadRemote` and mounts `./App`. The same code also runs standalone (`npm run dev`, port 5004; the image's `/`).

This document is the contract and the behaviour. [README.md](../../README.md) is the overview, [ARCHITECTURE.md](../../ARCHITECTURE.md) has the diagrams, [`.claude/`](../../.claude/CLAUDE.md) is the map for Claude Code, and [adr/](../architecture/adr) holds the decisions.

## 2. Responsibilities and boundaries

### 2.1 In scope

| Area | Detail |
|---|---|
| C9 Section workspace | Draft and review modes, unsupported claims, gap markers, comments, version conflict, review decision |
| C9a Ask AI | Draft, improve, ask a question, regenerate; the stream, the verdict, Insert and Replace, fact conflicts |
| C10 Approve & sign | Evidence tier, MFA step-up, invalidation on a content change |
| C11 Generation | Run status, outline approval, section states, quota pause |
| Overview | Links into C9–C11 |
| The `drafting` message catalog | `src/app/configuration/locales/en.json`, registered with `registerNamespace` |
| The image | nginx on 8080 |

### 2.2 Out of scope (owned elsewhere)

| Area | Owner |
|---|---|
| Sign-in, tokens, session, sign-out, workspace switch, the frame (sidebar, header, user menu, theme) | web-shell and the SDK `/auth` |
| Role to permission map | IAM and web-shell `permissions.ts` |
| Authorisation of every request | The APIs. UI checks are hints |
| The remote manifest, SRI, kill switch `remote.drafting.disabled` | web-shell and SDK `/mfe` |
| Tender screens C1–C8, C12–C17, Tender's Section reads and writes | `mfe-tender` and Tender |
| Retrieval, generation, verification, the run engine | Retrieval & Generation (R&G) |
| Quota, billing | Commercial (`quota.*` copy only here; billing opens in the billing remote) |
| Hosting, ingress, CloudFront buffering for streams | Platform (see web-shell `docs/hosting-without-cloudfront.md`) |

## 3. Architecture and source layout

```
src/
├── app/                         composition root
│   ├── App.tsx                  ./App (no props), DependenciesProvider, embedded or standalone router
│   ├── bootstrap/main.tsx       standalone entry (theme, ?aiCase=, runtime config, error boundary)
│   ├── bootstrap/remote.ts      placeholder entry the remote build needs
│   ├── layouts/PageLayout.tsx   the page outlet + error boundary keyed on the path
│   ├── routes/DraftingRoutes.tsx routes and workspaceBasename()
│   ├── providers/dependencies.ts  use cases, telemetry, AI adapters (fixture or real by flag)
│   ├── configuration/           i18n.ts, locales/en.json
│   └── styles/index.css         Tailwind entry only; tokens and components come from the shell's CSS
├── presentation/
│   ├── pages/                   DraftingHomePage, SectionWorkspacePage, ApproveSignPage, GenerationDashboardPage, SourcesPage
│   ├── components/drafting/     AskAiDrawer, SourcePanel, Sources (SourceCard, SourceList), QuotaNotice, DraftingDialog, LoadState, ui.tsx
│   ├── features/                useDraftingData, useLoadable, useDraftingAccess, useGenerationSession
│   ├── theme/themeMode.ts       showAppTheme (standalone)
│   └── dependencies.tsx         the injected contracts and useDependencies()
├── application/
│   ├── use-cases/drafting.ts    query and command use cases
│   ├── use-cases/generation.ts  GenerationSession (the stream state machine)
│   └── ports/                   generationStream, artefactContent, retrievalSets, telemetry
├── domain/
│   ├── entities/drafting.ts     sections, approvals, runs and the vocabularies
│   ├── entities/generation.ts   the AI contract: tier, frames, verdict, requests
│   ├── rules/section.ts         version conflict, comment feed
│   └── repositories/index.ts    DraftingRepository
├── infrastructure/
│   ├── api/generationStream.http.ts   the real AI adapter and the A-9 reader
│   ├── api/retrievalSets.http.ts      the R-5 reader
│   ├── fixtures/                snapshot.ts, draftingRepository.ts, generationStream.ts
│   ├── telemetry/metrics.ts     the only meter
│   ├── storage/themePreference.ts, configuration/standalone.ts, auth/signIn.ts
└── shared/                      constants/app.ts (APP_ID), hooks/ (useDismiss, useFocusTrap), ui/themes.ts
```

**Layer rule.** `app` → `presentation` → `application` → `domain`; `infrastructure` implements the domain's repository contract and the application's ports; `shared` depends on nothing of ours. Pages get dependencies from `useDependencies()` and never import infrastructure. Business rules sit in `domain/rules`, use cases in `application/use-cases` (no React or browser). `npm run arch-lint` (dependency-cruiser) and `test/unit/layer-rules.test.ts` enforce this.

## 4. Runtime contract with the shell

### 4.1 Container

| | |
|---|---|
| Name | `drafting` (`pluginPlatform({ role: 'remote', name: 'drafting' })`) |
| Expose | `./App` from `src/app/App.tsx` |
| Entry | `remoteEntry.js`, which defines `window.__platform_mfe_drafting` synchronously. `splitChunks` is async-only, there is no HMR or live reload in dev, and the remote keeps the preset's `assetPrefix: 'auto'` (the standalone environment uses `/`) |
| Integrity | `config/remote-manifest-entry.mjs` writes `dist/remote-manifest-entry.json` with the sha384 of `remoteEntry.js` |

### 4.2 Shared modules

React, React DOM, the OTel API and the platform SDK are strict singletons supplied by the shell; the SDK is never bundled into the remote (`import: false`). All three platform packages are pinned to the shell's exact version, or the preset fails the build. **Upgrade order: the shell first.**

### 4.3 Props

`./App` takes **no props**. The user, sign-out and theme are the shell's.

### 4.4 Routes

The remote's routes are relative to `/drafting/*`; the workspace basename `/t/<slug>` is applied once.

| Screen | Path | `useRouteTemplate` |
|---|---|---|
| Overview | `/drafting` | `/t/:slug/drafting` |
| C9 | `/drafting/sections/:sectionId?mode=draft\|review` | `/t/:slug/drafting/sections/:sectionId` |
| C10 | `/drafting/approve/:deliverableId` | `/t/:slug/drafting/approve/:deliverableId` |
| C11 | `/drafting/generate/:jobId` | `/t/:slug/drafting/generate/:jobId` |
| C9b | `/drafting/sources/:retrievalSetId?chunk=` | `/t/:slug/drafting/sources/:retrievalSetId` |

web-shell's Drafting sub-menu links to `sections/sec-methodology?mode=draft`, `generate/gen-tech-1` and `approve/…`. Those fixture ids and routes are part of the contract.

### 4.5 Runtime configuration

| Setting | Use |
|---|---|
| `auth.signInUrl` | Standalone logout target. Absent: the page root reloads |
| `flags["drafting.ai.live"]` (or the tenant's feature flag) | Turns the real AI adapter on. Default off. Read on every call |

Inside the shell the shell's runtime config applies. Standalone, `main.tsx` loads `/config/runtime.json` (`startStandalone`). The dev server serves `config/runtime.local.json`. Never compile in an environment value; `BUILD_VERSION` is the only build-time value.

## 5. Platform SDK usage

| Need | SDK API used |
|---|---|
| Data loading with abort and retry | `useApi` (`useLoadable`) |
| Messages | `registerNamespace`, `useT('drafting')` |
| Dates | `formatDate` (`/i18n`) |
| Permissions, read-only, step-up | `useHasPermission`, `useReadOnly`, `useStepUp` |
| Workspace, tenant id | `useWorkspace`, `slugFromPath`, `useSessionContext` (`tenantId` for UM-T1) |
| Navigation to another remote | `navigate('billing', path)` (`/nav`) |
| Route templates | `useRouteTemplate` |
| AI streams | `createApiClient().stream()`, `parseProblemBody`, `ProblemError`, `NetworkError` (`/http`, `/problem`) |
| Flags | `getFlag` (`/flags`) |
| Metrics, logging | `getServiceMeter`, `getLogger` |
| Storage | `storage('drafting')` (theme keys) |
| Error boundary | `MFEErrorBoundary` |
| Tests | `createTestPlatform`, `mockApi`, `mockProblem`, `mockSse` (`/testing`) |

Public subpaths only. Nothing here reimplements an SDK capability. In particular there is no token read, no hand-written stream reader and no `openEventStream` for the AI routes.

## 6. Domain model

### 6.1 Sections (`src/domain/entities/drafting.ts`)

`SectionWorkspace` carries the screen's data plus, for R&G, `tenderId`, `tenderSectionRef`, `sectionType` and an optional `aiProvenance { artefactId, artefactVersionId? }` set when AI text was inserted. `evidenceTier` is an `EvidenceTier`. `sources[]` have a `rank`, not a grade. All four are **fixture values** until Tender's Section reads exist.

### 6.2 Three vocabularies, never on one chip

| Vocabulary | Values | Where it appears |
|---|---|---|
| **Evidence tier** (`EvidenceTier`) | `SUPPORTED`, `PARTIAL`, `INSUFFICIENT`, `NOT_COMPUTED` | Verdict badge, section, approval, a complete generation section. Not graded is grey and never green. Completeness is separate |
| **Run status** (`RunStatus`) | `pending`, `outline_building`, `awaiting_outline_approval`, `generating`, `suspended`, `complete`, `failed`, `cancelled` | C11 header panel, overview, other-job links |
| **Section state** (`SectionState`) | `pending`, `generating`, `complete`, `gap`, `failed` (+ `flaggedForReview`) | C11 section rows. Distinct from Tender's review state |

`RunFailureReason` has nine values (`scope_revoked`, `quota_exhausted`, `inference_unavailable`, `residency_capacity`, `artefact_store_unwritable`, `gate_expired`, `schema_violation`, `tenant_suspended`, `internal`). `RunStage` has five (`outline`, `stage1`, `stage2`, `coherence`, `extract`). The constants are exported so tests pin their size.

### 6.3 Runs and outlines

`GenerationJob { id, title, status, failureReason?, progress, currentStage, outline, sections[] }`. `Outline { state, version, sections: {ref, type}[], gateExpiresAt? }` with `state` one of `none`, `building`, `ready`, `approved`, `revising`. A `suspended` run with `quota_exhausted` shows the billing prompt; with `tenant_suspended` it only says to wait. A gap or failed section never blocks the document.

### 6.4 The AI contract (`src/domain/entities/generation.ts`)

| Type | Meaning |
|---|---|
| `DraftFrame` | `{ delta, citationRefs[] }` (provisional markers, inert until the verdict) |
| `VerdictFrame` | `artefactId`, `generationId`, `artefactVersionId?`, `versionNo?` (the artefact's; absent on A-6), `sectionVersionNo?` (A-9's `{no}`; absent until R&G ships it), `citationMap?` (marker `c-NN` to chunk id; absent for older versions), `retrievalSetId?`, `citations[]` (`claimOrdinal`, `outcome` supported/unsupported/miscited/gap, chunk ids), `groundedness` (counts), `completeness` (`verdict`, `missedItems[]`), `evidenceTier`, `eligibility` (incl. `clamped`), `degradationMarkers[]`, `delivery`, `disclaimerRef?`, `refusal?`, `replay?`, `sectionVersionId?`, `priorSectionVersionId?` (A-6 only), `factConflict?` |
| `AnswerRequest` (R-2) | `question` (≤ 4,000), `scope { tenderId?, collectionTypes }`, `requestedMode` |
| `DraftRequest` (R-3) | `tenderId`, `tenderSectionRef`, `sectionType`, `userPrompt` (≤ 8,000), `scope`, `requestedMode` |
| `RegenerateRequest` (A-6) | `baseVersionId` (the optimistic lock), `instruction?` |
| `FactResolution` | `keep_established`, `update_fact`, `dismiss` |
| `AiProvenance` | `{ artefactId, artefactVersionId? }`, stored with an inserted version |

Scope chips map to `collection_types`: "Tender Document" → `tender` (with `tender_id`), "Company History" → `tenant`, "Reference Library" → `reference`.

### 6.5 Rules (`domain/rules/section.ts`)

`versionConflict` (saving an older version opens the conflict dialog), `alignToLatest`, and the comment feed. These have no React or storage imports.

## 7. Key flows

### 7.1 Mount inside web-shell

The shell's `RemoteBoundary` loads the container, calls `get('./App')` and renders it inside the shell's router. `App` sees a router context and renders `DraftingRoutes` relative. `WithDependencies` builds the dependencies once (`createDependencies`) unless a provider above supplies them (tests).

### 7.2 Standalone

`main.tsx` applies the stored theme, calls `enableQueryScenarios()`, awaits `startStandalone()` (never rejects; a missing config is a warning) and renders `App` inside `MFEErrorBoundary`. `App` has no router, so it creates a `BrowserRouter` with the workspace basename and redirects `*` to `/drafting`.

### 7.3 Ask AI, one generation

1. The workspace opens the drawer with a `target` (`tenderId`, `tenderSectionRef`, `sectionType`, and `artefactId` + `baseVersionId` when the section already carries AI text).
2. Generate is enabled only with at least one source (not for regenerate) and an instruction (optional for regenerate), capped at 8,000 (4,000 for a question).
3. `GenerationSession.start()` mints an idempotency key and opens the stream. States: connecting → blocking (open, no text) → phase1 → verified | refused | unverified.
4. The drawer shows the tier badge first, then the text, the verdict detail and the verified citation list (by claim ordinal), then Insert / Replace.
5. Insert or Replace writes the text with the provenance (`insertParagraph` / `replaceBody`). A not-graded or insufficient result needs an explicit acknowledgement first. Both write an unapproved version; Tender persistence is not built.

### 7.4 A dropped stream

The text so far is kept and labelled "Unverified draft". **Check the result** re-sends the same request with the **same key**. R&G answers with one verdict (`replay: true`, no text). The session then reads the stored text with A-9 and only then offers Insert. The ref is the sent `tenderSectionRef` (R-3) or A-6's own `ref`; the number is the verdict's `sectionVersionNo`, **never** `versionNo` (the artefact version counts separately and is absent on A-6). If the text cannot be read (a `404` counts), the verdict has no `sectionVersionNo` (R&G not yet deployed with it), or the request was an answer (needs A-4, not built), the result is shown with "nothing to insert". A `409` carrying an in-flight generation id means "still generating": back off 2, 4, 8 s up to 30 s.

### 7.5 Regenerate and fact conflicts

Regenerate (A-6) is offered only when the section carries `aiProvenance` with a version. It sends `base_version_id`; there is no idempotency key. A `409 OPTIMISTIC_LOCK_CONFLICT` says to reload. When the verdict carries a `factConflict`, the drawer shows the instruction value against the established value and three choices. `GenerationSession.resolveFactConflict()` posts the resolution (A-7). `keep_established` and `update_fact` then start a **new** regenerate request; `dismiss` closes the conflict. `update_fact` reports how many other sections are flagged for review. A `409 WORKFLOW_STATE_CONFLICT` says someone already resolved it.

### 7.6 Outline approval (C11)

A run in `awaiting_outline_approval` shows the outline version, the expiry date with days left, and the ordered section types. Approve moves the fixture run to `generating` and its outline to `approved`. The real route (W-3) needs `outline_version`; it is not sent yet.

### 7.7 Sources: markers, claims and C9b

| Where | Behaviour |
|---|---|
| Phase 1 (before the verdict) | `[c-NN]` markers are plain text (GEN-1) |
| Verdict **with** `citationMap` | Each `[c-NN]` in the text is a button. A click maps it to a chunk id, reads the set with R-5 (`verdict.retrievalSetId`, once per session) and opens a `SourceCard` in a panel. A marker missing from the map, a chunk missing from the set, or a set without an id shows "This source is not available"; a `purged` chunk shows "Source deleted since" |
| Verdict **without** `citationMap` | Markers stay plain text |
| Verified claims | A `supported` or `miscited` claim has "View sources" (the `corrected_chunk_ids` with a "Citation corrected" tag for a `miscited` claim that has them, otherwise the cited ones). An `unsupported` claim has none; a `gap` claim says "Not found in the sources". Works without `citationMap` |
| "See all sources" | Opens C9b at `/drafting/sources/:retrievalSetId?chunk=<id>` |
| C9b | `SourcesPage` reads R-5 afresh on open: the verdict line, the quality notice (`values_provisional` or degradation markers), the clamped notice, ranked `SourceCard`s filtered by document role and by collection weighting, the purge notice, a details list. `?chunk=` highlights and scrolls to a row. States: loading, `404` "This source list has expired", `503 SCOPE_STORE_UNAVAILABLE` "We can't check your access right now" (never "no access"), any other failure "Sources can't be loaded right now", empty "Nothing was found in the sources" |
| "Open in documents" | `navigate('tenders', '/t/<slug>/tenders/<tenderId>/documents?doc=<documentId>&version=<n>')` when the set names a tender. The query is a proposal for mfe-tender's C4 |

`SourceCard` and `SourceList` fetch nothing, so C18 and C9 can reuse them. Excerpts are rendered as text. R-5's `heading_path` is one string, and a chunk carries a collection id and weight but no collection type, so the collection filter is "weighted lower" (weight below 1) rather than by type.

### 7.8 Approve & sign (C10)

The evidence tier shows first. Sign needs step-up (`useStepUp`); a content change after the record was prepared invalidates it. All values are fixtures.

## 8. The AI stream contract

### 8.1 Routes

| Route | Port method | Body (wire) |
|---|---|---|
| `POST /v1/answers` (R-2) | `answer` | `question`, `scope { tender_id?, collection_types }`, `requested_mode` |
| `POST /v1/sections/drafts` (R-3) | `draft` | `tender_id`, `tender_section_ref`, `section_type`, `user_prompt`, `scope`, `requested_mode` |
| `POST /v1/artefacts/:id/sections/:ref/regenerate` (A-6) | `regenerateSection` | `base_version_id`, `instruction?` |
| `POST /v1/artefacts/:id/sections/:ref/fact-conflict-resolution` (A-7) | `resolveFactConflict` | `conflict_id`, `resolution` |
| `GET /v1/artefacts/:id/sections/:ref/versions/:version/content` (A-9) | `ArtefactContent.read` | none |
| `GET /v1/retrieval-sets/:id` (R-5) | `RetrievalSets.get` (through `RetrievalSetCache`) | none |

Route templates start at `/v1/…`; the client's base URL is `/api`. The request goes out through `ApiClient.stream()` with `idleTimeoutMs` 45 s (three missed 15 s heartbeats), `firstByteTimeoutMs` 45 s on R-3 and A-6 (R&G's stream deadline is 40 s, above the SDK's 35 s default) and the SDK default on R-2 (deadline 12 s), and no total deadline. The 45 s is from local figures; revisit with R&G's staging ones (OQ-34). `Idempotency-Key` is sent for R-2 and R-3 only.

### 8.2 Frames

`draft` (repeated), then exactly one `verdict` or `error`. Heartbeat comments are dropped by the SDK. Unknown event names are ignored. The iterator ends after the terminal frame, throws a `NetworkError` on a drop or a malformed frame, and ends quietly after a Stop. The blocking path (compliance sections) sends no `draft`: the drawer shows "Verifying…" until the verdict.

### 8.3 State machine (`GenerationSession`)

| State | Meaning | Leaves on |
|---|---|---|
| `idle` | Nothing in flight | `start` |
| `connecting` | Request sent, headers not back | Open → `blocking`; a problem → `failed-before-start` |
| `blocking` | Open, no text yet | `draft` → `phase1`; verdict → `verified` / `refused` |
| `phase1` | Text arriving, markers provisional | `verdict`, `error`, drop, Stop |
| `verified` | Verdict in hand. `textState` is `ready`, `loading` or `unavailable` | close, or a fact conflict → `connecting` |
| `refused` | Verdict with `refusal`; no text, no tier | Rephrase, Try again, close |
| `unverified` | Error frame, drop, or Stop. Keeps the text | Replay (same key), Try again (new key), close |
| `failed-before-start` | A problem before the first byte (or no response) | Try again, close |

`stop()` aborts the signal and labels the text "Stopped — unverified"; R&G may still finish and use tokens. A `reset()` or `stop()` bumps a run counter, so a late frame, a late rejection or a late A-9 result from an old stream is ignored.

### 8.4 Refusals before the first byte

| Status | Code | Shown |
|---|---|---|
| 422 | `REQUIRED_INPUT_MISSING` | The missing roles from `missingRoles` (keys only) |
| 429 | `QUOTA_EXHAUSTED` | "AI Credits Exhausted" and `QuotaNotice` (`manage:subscription` gets Buy tokens, `change:plan` gets Upgrade; links carry `?from=ai-quota`; reset date from UM-T1 `period.end`, `GET /v1/tenants/:id/usage`, read only for `manage:subscription` holders; a member gets no call and no date, "ask your admin" only; the UTC month start is the fallback while loading or on failure) |
| 403 | `GENERATION_NOT_PERMITTED` | Not permitted |
| 409 | `IDEMPOTENCY_KEY_CONFLICT` | "Still generating. Try again shortly." |
| 409 | `TENDER_CLOSED` | Read-only |
| 409 | `OPTIMISTIC_LOCK_CONFLICT` | Reload to see the latest version |
| 413 | `USER_INPUT_OVER_BUDGET` | Shorten the instruction |
| other | any | The problem's title |
| none | timeout or no response | "No response from the server" |

### 8.5 Adapters

| | Fixture | HTTP |
|---|---|---|
| File | `fixtures/generationStream.ts` | `api/generationStream.http.ts` |
| Chosen | Flag off (default) | Flag `drafting.ai.live` on, per call |
| Cases | `normal`, `supported`, `notGraded`, `blocking`, `refusal`, `errorFrame`, `drop`, `degraded`, `clamped`, `factConflict`, `secondDraft` (section number ≠ artefact version), `noCitationMap`, `requiredInputMissing`, `quota`, `notPermitted`, `keyConflict`, `overBudget`. A replay of a dropped key yields one `replay` verdict. A regenerate is scripted as `normal` (or `factConflict`) with A-6 fields: no `version_no`, section version 3, `prior_section_version_id` | n/a |
| Standalone switch | `?aiCase=<scenario>`, enabled only by `main.tsx` | n/a |

## 9. Access

`useDraftingAccess().canWrite = use:ai-drafting && !useReadOnly()`. `use:ai-drafting` is the spec's permission for every role from member up; web-shell `v0.7.1` grants it to all four roles ([ADR 0008](../architecture/adr/0008-use-ai-drafting-access.md)). The permission comes from the shell's role map at run time, so **this remote must be deployed only with web-shell `v0.7.1` or later**: on `v0.7.0` or earlier nobody can write. Standalone has no grants, so the screens are view-only. Read-only workspaces disable every write and Generate.

## 10. Observability

Logs, metrics and traces go through the platform SDK only, behind the `DraftingTelemetry` port ([logs and traces](../observability/logs-and-traces.md)); a test fails on `console`, `@opentelemetry/*` or an SDK telemetry import outside `infrastructure`. Traces: `drafting.screen.load`, `drafting.run.read`, `drafting.search`, `drafting.ai.stream`. All metrics go through the SDK's `getServiceMeter`, defined in `src/infrastructure/telemetry/metrics.ts` and listed in [docs/observability/metrics.md](../observability/metrics.md). `test/unit/metrics` checks them against the observability standard. Tier 3, prefix `portal_drafting_`.

| Metric | Labels |
|---|---|
| `portal_drafting_screen_loads_total`, `…_screen_load_duration_seconds` | `screen`, `trigger`, `outcome` |
| `portal_drafting_step_up_requests_total`, `…_step_up_results_total` | `outcome` |
| `portal_drafting_actions_total` | `action`, `outcome` |
| `portal_drafting_generations_total` | `kind` (answer, draft, regenerate), `result` (verified, refused, error, dropped, stopped, failed) |

The SDK also records the stream's own metrics (see the platform stream handoff). A malformed stream frame is logged as a warning with the request id and never the frame.

## 11. Failure handling

| Failure | Behaviour |
|---|---|
| A page throws while rendering | `MFEErrorBoundary` in `PageLayout` replaces only the page, keyed on the path |
| A load fails | `LoadState` with Retry; a superseded load is not counted |
| Unknown id | Not-found message |
| AI refusal or fault | §8.4, §8.3 |
| Standalone config missing | A warning; the page renders with SDK defaults |
| Flag on but R&G unreachable | The refusal path "No response from the server" |

## 12. Testing

Vitest 5, happy-dom, Testing Library. Tests live in `test/`. Use `startPlatform()` and `platform.Wrapper` from `test/fixtures/platform.ts`; inject dependencies with `createDependencies({...})` inside a `DependenciesProvider` rather than mocking modules. The real adapter is tested against the SDK's `mockApi` and `mockSse`.

| Directory | Covers |
|---|---|
| `test/unit/domain`, `application` | Rules, use cases, `GenerationSession` (key reuse, replay, A-9, backoff, Stop, fact conflicts, late results) |
| `test/unit/infrastructure` | The http adapter (frames, snake_case, A-9, A-7, malformed frames), the fixture adapter and the flag switch, standalone config |
| `test/unit/app` | The composition root and `useGenerationSession` |
| `test/unit/metrics` | The standard, the inventory doc, the recorded points |
| `test/unit/layer-rules`, `no-sdk-duplicates`, `i18n-catalog` | Source scans: layer direction, no SDK re-implementation, telemetry only through the SDK, unique message keys |
| `test/unit/presentation`, `infrastructure/telemetry` | The TanStack readers (`useAsync`, `useLoadable`), `useRun`, `useSearch`, and logs and spans in the SDK's in-memory collector |
| `test/integration` | axe on every screen and error state |
| `test/contract` | The shell's menu links, `./App` without props, one SDK version, the manifest entry |
| `test/smoke`, `test/browser` | The nginx image; Playwright in three engines on the production build ([ADR 0010](../architecture/adr/0010-test-layers-and-layer-scan.md)) |
| `test/e2e` | Overview, C9, Ask AI (every scripted case, validation, the requests sent, Insert / Replace / Regenerate, a11y status), clickable markers and claim sources, C9b, C10, C11 (every run status, section state and failure reason), access |

The gate is **95%** statements, branches, functions and lines (`.github/scripts/coverage-gate.mjs`). Current: statements 98.8%, branches 96.1%.

## 13. Build, image and CI

`npm run build`: `tsc`, empty `dist/`, `rsbuild build` for both environments, then the manifest entry. The image builds with Node 22 (BuildKit secret for the GitHub Packages token) and serves `dist` from nginx-unprivileged on 8080 as uid 101. `dist/` is git-ignored. CI is the `mfe-operator` pipeline: `ci.yml` (test, quality, OWASP dependencies, image, Trivy, smoke, publish), `changelog-check.yml` and `release.yml` ([docs/pipeline](../pipeline/README.md)). It has not run on GitHub yet (billing).

## 14. Security

No tokens are read or stored. The SDK sends the token only to the page's own origin and refreshes it once on a 401. Streamed text is rendered as text. The idempotency key is a UUID in component state. `?aiCase=` is inert inside the shell. The image's nginx sets no CSP of its own; the standalone page loads no third-party origin (fonts are self-hosted). `npm audit` reports 0 vulnerabilities.

## 15. Open items

| # | Item | Needs |
|---|---|---|
| 1 | **Turn on `drafting.ai.live`** | R&G deployed with a Model Gateway; web-shell's stream deployment items (collector allowlist, stream path check, CloudFront buffering); Tender's Section reads for real `tenderId`, `tenderSectionRef`, `sectionType` |
| 2 | Confirm the assumed contracts | A-9 response shape (`{content}`), the A-7 path, fact-conflict `choices` as strings, `missed_items` as strings, the `completeness` and `groundedness` field names, the scope chip → `collection_types` map |
| 4 | Tender persistence of Insert / Replace | Tender's draft write carrying `artefact_id` and `artefact_version_id` (LLM-UX-4); today it updates the session fixture |
| 5 | Replayed answers | A-4 for an R-2 replay (its synthetic section id). R-3 and A-6 replays read A-9 once R&G deploys `section_version_no` (LLM-FE-Q8; mapped and tested here) |
| 6 | "Compare with previous" (C9c) | Its screen; show "Compare" only with `priorSectionVersionId` (A-6). C9b (sources) is built |
| 7 | ~~Citation markers as links~~ | Closed: after the verdict a marker opens its R-5 chunk when R&G sends `citation_map` (inert without it); verified claims open their (corrected) chunks either way. Waiting on R&G to deploy R-5 and the map |
| 8 | Disclaimer text | LLM-FE-Q9: Tender resolves `disclaimerRef`; only the ref is shown |
| 9 | Outline editor, Cancel, Resume (W-3 to W-7) | The API; the outline version is not sent on approve |
| 10 | Domain Profile labels for section types | Tender; types are shown as plain words |
| 11 | CI extras | Secret `NVD_API_KEY`; making the checks required on `main` |
| 12 | Browser journeys | Playwright covers the production build and the cross-origin load; sign-in and the C9 / C10 / C11 journeys need the shell and an API. axe runs in `test/integration`; one browser contrast defect (white on `#8b5cf6`, the approval link) is `test.fail()` until fixed |
