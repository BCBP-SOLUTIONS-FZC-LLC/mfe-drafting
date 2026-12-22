# Changelog

All notable changes to this remote are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html) as described in [VERSIONING.md](VERSIONING.md).

Nothing is tagged yet. `package.json` `version` is `0.0.0`. Everything that is true of the tree today is listed under `[Unreleased]`. The first Git tag will move those notes into a dated `## [X.Y.Z]` section. Pull requests that change `src/`, dependencies, the Dockerfile, or nginx config should add a line under `[Unreleased]`.

## [Unreleased]

### Fixed

- Section workspace no longer fails with "Something went wrong" when React reconnects the editor's effects after Tiptap has destroyed the editor (`editor.schema` null).

### Changed

- Local development: `docker-compose.yml` serves the image and, with the `ai` profile, runs R&G with local models; `dev/ai/` seeds fictional sample documents. `DRAFTING_AI_LOCAL=1` connects the dev server's Ask AI to it. Nothing here is part of a build.
- Docs name web-shell `0.8.1` as the current shell (SDK still `1.0.0-alpha.12`). Writes still need `0.7.1`+; the quota notice's Buy tokens and Upgrade buttons need `0.8.0`+, which grants `manage:subscription` and `change:plan`.

- R-3 and A-6 pass `firstByteTimeoutMs: 45_000` (R&G's stream deadline is 40 s, above the SDK's 35 s default); R-2 keeps the default.
- A replayed verdict's text is read with A-9 from the verdict's `section_version_no` (never from the artefact `version_no`), for R-3 and A-6 alike; the A-6 guard is gone. **Until R&G deploys `section_version_no` the read is skipped**, so the verdict has no text to show, on every route. An R-2 answer has no section ref here and stays unread.
- The verdict maps `citation_map` (marker to chunk id; absent for older versions; the markers it enables are clickable, see C9b below). An A-6 verdict with no `version_no` shows "Section version {n}".
- Fixture scenarios `secondDraft` (section number differs from the artefact version) and `noCitationMap`; the scripted regenerate is an A-6 verdict (`version_no` absent, section version 3, `prior_section_version_id`).

- `QuotaNotice`: the Buy tokens and Upgrade links carry `?from=ai-quota`; the reset date is read from Commercial UM-T1 `period.end` (`GET /v1/tenants/:id/usage`), with the UTC month start only as a fallback (members, who cannot read UM-T1, get no call and no date); Upgrade shows only with `change:plan` (Buy tokens stays on `manage:subscription`).

- Writing needs `use:ai-drafting` only; the `update:tender` fallback is removed (web-shell v0.7.1 grants it to every role). **Deploy only with web-shell v0.7.1 or later**: on v0.7.0 or earlier nobody can write.

- Dependency bumps in one change: image builder `node:25-bookworm`, runtime `nginx-unprivileged:1.31-alpine`, `github/codeql-action` 4.39.7.

### Fixed

- A replayed regeneration no longer calls A-9 with the artefact version number (A-9 wants the section version); it shows "nothing to insert" until R&G puts the section version on the verdict.
- Image: `apk upgrade` on the pinned nginx base so the Trivy gate passes (pcre2, busybox, libtiff, zlib had fixes the base lacked).

### Added

- Dev server only: the standalone page grants write access with `?canWrite=1`. No build includes it.
- The C9 section text is editable (TipTap): a page view with a formatting toolbar, undo, redo and word count, in draft mode with write access. It opens and downloads `.docx` files, converted in the browser. Headings, lists, tables, marks and alignment last for the session only (Tender has no format for them yet), and there is no drafting API, so no edit survives a reload. **Discard Mine** restores the text as last saved.
- Section workspace layout: the section is a document page; Ask AI is a docked panel beside it (no overlay, the page stays usable), switching with Sources and comments. Verified AI text also shows in the document, with **Accept** and **Reject**; Accept needs the same weak-evidence confirmation as Insert.
- Select text in the section editor to **Ask about this**, **Rewrite**, **Shorten**, **Expand** or give a custom instruction; **Replace selection** or **Insert below** after the verdict, and nothing is written if the selected text changed. R&G has no passage route, so the passage travels in the R-2 question or R-3 instruction (unconfirmed for a live backend). A changed body shows **Edited, not re-checked** beside its evidence tier.
- C9b "Why these sources" at `/drafting/sources/:retrievalSetId` (`?chunk=` highlights a row), and clickable citation markers in the Ask AI drawer. Reads R-5 `GET /v1/retrieval-sets/:id` through a new `RetrievalSets` port (fixture by default, the SDK client when `drafting.ai.live` is on), cached per session. After the verdict a `[c-NN]` marker opens its source when R&G sends `citation_map` (inert without it); verified claims open their (corrected) chunks either way; a missing, purged or unreadable source shows its own state. `SourceCard` and `SourceList` are reusable. New screen label `sources` on the screen-load metrics. Closes LLD open item #7. R-5 is not deployed yet.
- CI and release pipeline, modelled on `mfe-operator`: `ci.yml`, `validate-test`, `validate-quality`, `validate-dependencies` (OWASP), `changelog-check`, `release.yml`, the scripts they call, CODEOWNERS, Dependabot, issue and PR templates, `.trivyignore`, `.gitattributes`.

### Documentation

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
