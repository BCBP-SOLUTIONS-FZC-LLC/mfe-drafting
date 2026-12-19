# CLAUDE.md

Guidance for Claude Code in **mfe-drafting**, the section drafting, AI assist, approve-and-sign and generation remote (`drafting`) that web-shell loads. Detail lives in the files under [See Also](#see-also); this file is what must always be in context.

## What This Repo Is

A Module Federation **remote**, container `drafting`, exposing `./App` (`src/app/App.tsx`, no props). web-shell loads `remoteEntry.js` with the platform SDK's `loadRemote` and mounts `App` at `/t/<slug>/drafting/*`. The same code also runs standalone (`npm run dev`, port 5004; the image's `/`).

React 19, React Router 7, TanStack Query 5 (server state: `useAsync` / `useLoadable`, ADR 0001), Tailwind 4, Rsbuild 2 (Rspack) with `@bcbp-solutions-fzc-llc/webpack-preset/rsbuild`, Vitest 5 + happy-dom, nginx image on port 8080. Node 26 in CI and the image (`.nvmrc`; `engines` `>=22`), npm. Packages `@bcbp-solutions-fzc-llc/*` come from **GitHub Packages**: `export NODE_AUTH_TOKEN=$(gh auth token)` before `npm ci` / `npm install`.

**Status (2026-12-18):** `main` (PRs #2, #8, #10, #12, #13 merged); `package.json` is `0.0.0`, nothing tagged. Platform packages `1.0.0-alpha.12`, web-shell `0.8.1`'s version, unchanged since `0.7.0` (the shell must be deployed first; `0.8.0`+ grants the Commercial permissions the quota notice needs). Data is **fixtures**: there is no drafting API. AI streams (R-2, R-3, A-6) are built behind a port: a scripted **fixture adapter by default**, the real adapter over `ApiClient.stream()` only when the runtime flag `drafting.ai.live` is on. Entities follow the R&G contract (evidence tier, eight run statuses, five section states). Writes need `use:ai-drafting` (web-shell `v0.7.1`+; the `update:tender` fallback is gone). CI is the `mfe-operator` pipeline (`ci.yml`, `validate-*`, `changelog-check.yml`, `release.yml`); GitHub does not start its jobs because the account's payments are blocked, so it has not run on these commits. Open items: [LLD §15](../docs/lld/mfe-drafting-lld.md#15-open-items).

**Owns:** C9 section workspace, C9a Ask AI, C9b sources, C10 approve & sign, C11 generation dashboard, the `drafting` message catalog, the nginx image. **Not the frame:** sidebar, header, user menu, theme and sign-out are web-shell's (`PageLayout` is the page outlet only).

**Does NOT own:** sign-in, tokens, session, sign-out (SDK `/auth` in web-shell); roles and the role → permission map (IAM, web-shell `permissions.ts`); authorisation (the APIs; UI checks are hints); the remote manifest, SRI and kill switch `remote.drafting.disabled` (web-shell + SDK `/mfe`); Tender screens and Section reads (`mfe-tender`); retrieval and generation (R&G).

## Common Commands

```bash
npm ci                     # needs NODE_AUTH_TOKEN (read:packages)
npm run dev                # http://localhost:5004 (strictPort; remote + standalone)
npm test                   # Vitest once
npm run test:ci            # coverage + the 95% gate (.github/scripts/coverage-gate.mjs)
npm run lint               # ESLint with the platform rules
npx tsc --noEmit           # typecheck (also the first step of build)
npm run build              # tsc, empty dist/, both Rsbuild environments, manifest entry
```

One test: `npx vitest run test/unit/application/generationSession.test.ts -t "replay"`. Full list: [`operations.md`](operations.md).

## Critical Rules (do not break)

- **Layers:** `src/app` (composition root) → `src/presentation` → `src/application` → `src/domain`; `src/infrastructure` implements the domain's repository contract and the application's ports; `src/shared` depends on nothing of ours. Rules in `domain/rules`, use cases in `application/use-cases` (no React or browser in either), data access behind a contract with its implementation in `infrastructure/` and its wiring only in `src/app/providers/dependencies.ts`. Pages get dependencies with `useDependencies()`, never by importing infrastructure. `npm run arch-lint` (`.dependency-cruiser.cjs`) fails on an undeclared dependency; `test/unit/arch-lint.test.ts` proves each rule fires and `layer-rules.test.ts` scans import direction too (ADR 0010).
- **Use the platform SDK; never reimplement it.** Data loading (`useApi`), messages (`useT`), permissions, read-only, step-up, dates (`formatDate`), flags (`getFlag`), storage, metrics. Public subpaths only. If the SDK lacks something, write it up as a `.md` for platform-reactcommon in `/Users/vijayaragavan/XPertPMS/frontend/`.
- **The SDK comes from the shell.** All three `@bcbp-solutions-fzc-llc/*` packages are pinned to **web-shell's exact version** (`1.0.0-alpha.12`); the SDK is a peer dependency, never bundled (`import: false`). Upgrade the shell first, then this remote.
- **AI streams (ADR 0007):** read them only through `GenerationStream` / `ApiClient.stream()`. **Never** write a `fetch` + `ReadableStream` reader, read the access token, use `openEventStream` for these routes, or ask a proxy to buffer them into JSON. The UI never constructs an adapter: only the composition root does, and it chooses fixture or real per call from the flag `drafting.ai.live` (default off).
- **Stream rules (`GenerationSession`):** one stream per Section; an `Idempotency-Key` per intent (a new key only for a new intent), reused on a replay; after a drop re-send with the **same** key; a replayed verdict carries no text, so read it with A-9 by the verdict's `sectionVersionNo` (never `versionNo`; none, no read) and never show the partial text as verified; R-3 and A-6 pass `firstByteTimeoutMs` 45 s, R-2 the default; badge first, then text; Insert / Replace only after a verdict, only with the verified text, and only after the user accepts `INSUFFICIENT` / `NOT_COMPUTED`; Stop aborts and labels "Stopped — unverified". Requests are camelCase in the app and snake_case on the wire (the adapter maps both ways, never a component).
- **Sources (R-5):** read only through `RetrievalSets` / `RetrievalSetCache` (fixture by default, `ApiClient` when `drafting.ai.live` is on). A `[c-NN]` marker is a button only after the verdict and only with R&G's `citationMap`; a claim opens its (corrected) chunks either way. A missing, purged or unreadable source shows its own state, never a silent failure and never a bare chunk id. Excerpts are text. C9b is `sources/:retrievalSetId`.
- **Three vocabularies, never on one chip:** evidence tier (`SUPPORTED`, `PARTIAL`, `INSUFFICIENT`, `NOT_COMPUTED`; not graded is grey, never green), run status (eight values), section state (five values). No letter grades; a source shows its `rank` (ADR 0009).
- **Access by permission, never by role name:** `useDraftingAccess` = `use:ai-drafting && !useReadOnly()` (ADR 0008). The permission comes from the shell's role map, so deploy this remote only with web-shell `v0.7.1` or later.
- **Container contract:** name `drafting`, expose `./App`, `remoteEntry.js` defines `__platform_mfe_drafting` synchronously. Keep `splitChunks` async-only, the dev server without HMR/live reload, and the standalone environment's `assetPrefix: '/'`. `./App` takes **no props**. `web-shell`'s Drafting sub-menu links to `sections/sec-methodology?mode=draft`, `generate/gen-tech-1` and the approve route: do not rename those fixture ids or routes.
- **Every UI string is a key in `src/app/configuration/locales/en.json`.** No duplicate keys.
- **Config:** per-environment values come from the SDK runtime config (`/config/runtime.json`; the standalone page loads it in `src/infrastructure/configuration/standalone.ts`). The AI flag and `auth.signInUrl` live there. **Never compile in an environment-specific value**; `BUILD_VERSION` is the only build-time value. The dev server serves `config/runtime.local.json`.
- **No raw browser storage, no tokens, no unsafe HTML.** Theme keys go through the SDK `storage('drafting')`. The idempotency key stays in component state.
- **Popups and dialogs** use `useDismiss` and `useFocusTrap`; do not hand-roll document listeners.
- **Logs and traces** go through `telemetry.log` / `telemetry.span` (the `DraftingTelemetry` port) and the SDK only: no `console`, no `@opentelemetry/*`, no SDK logging/tracing/metrics import outside `src/infrastructure/telemetry` and the HTTP adapters; never log draft text, evidence or tokens (`docs/observability/logs-and-traces.md`, enforced by `no-sdk-duplicates`).
- **Metrics** go through the SDK's `getServiceMeter` only, defined in `src/infrastructure/telemetry/metrics.ts` (Tier 3 `portal_drafting_*`, closed label value sets) and listed in `docs/observability/metrics.md` in the same PR; `test/unit/metrics` enforces the standard.
- **Diagrams:** edit `docs/architecture/mermaid/*.mmd` and the matching fence in `ARCHITECTURE.md` together.
- **Changelog:** a PR touching `src/`, dependencies, the Dockerfile, nginx, `rsbuild.config.ts` or `index.html` adds a line under `[Unreleased]`.
- **Coverage gate** is 95% on all four metrics; do not lower it.
- **`dist/` is build output and git-ignored.** Do not commit it.
- **Sibling repos are read-only** from here (`../web-shell`, platform-reactcommon, IAM, `../mfe-tender`). Cross-team asks go in a `.md` in `/Users/vijayaragavan/XPertPMS/frontend/` for the user to share.

## Conventions

- Tests live in `test/` ([ADR 0002](../docs/architecture/adr/0002-tests-stay-outside-src.md)): `test/unit/<area>/`, `test/e2e/`, `test/fixtures/`. Use `startPlatform()` / `platform.Wrapper` from `test/fixtures/platform.ts`; inject dependencies with `createDependencies({...})` inside a `DependenciesProvider` (a scripted `GenerationStream`, a custom repository, a failing adapter); do not mock SDK or `src` modules. Test the real adapter against the SDK's `mockApi` / `mockSse`.
- Docs in plain, direct English; tables over prose; every claim checkable against the code. Keep README, ARCHITECTURE, the LLD and this folder in step with the code.
- Branches `feat/…`, `fix/…`, `docs/…`, `chore/…`; PRs into `main`. Never merge with `--admin` unless the user says so.
- Commit and push only when asked. Commit messages end with the attribution line given in the session.

## See Also

| File | Contents |
|---|---|
| [`architecture.md`](architecture.md) | Source and test layout, the SDK map, build environments, where things live |
| [`operations.md`](operations.md) | Commands, CI, the image, runtime config and the AI flag, release steps |
| [`../docs/lld/mfe-drafting-lld.md`](../docs/lld/mfe-drafting-lld.md) | The contract, domain model, the AI stream, flows, failure handling, open items |
| [`../docs/architecture/`](../docs/architecture/README.md) | Mermaid sources, the constitution assessment, ADRs 0001–0009 |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | Diagrams, invariants, failure domains, threat notes |
| [`../README.md`](../README.md), [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Overview and setup; what a change must keep true, PR checklist |
| [`../VERSIONING.md`](../VERSIONING.md), [`../CHANGELOG.md`](../CHANGELOG.md) | The runtime contract and release rules; changes |
| [`../docs/observability/metrics.md`](../docs/observability/metrics.md) | Metric inventory |
| [`../test/README.md`](../test/README.md) | What each test folder covers |
