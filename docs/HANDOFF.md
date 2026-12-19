# mfe-drafting: hand-off

State of the repository on **2026-12-19**, branch `feat/llm-drafting-screens`. Read this first, then
[`.claude/CLAUDE.md`](../.claude/CLAUDE.md) (the rules), [`ARCHITECTURE.md`](../ARCHITECTURE.md) and the
[LLD](lld/mfe-drafting-lld.md). Every claim below can be checked against the code or by running the command beside it.

## 1. What this is

The `drafting` Module Federation remote: section workspace (C9), Ask AI (C9a), sources (C9b), versions (C9c),
approve and sign (C10), generation dashboard and outline review (C11, C11a). web-shell loads `remoteEntry.js` and
mounts `./App` at `/t/<slug>/drafting/*`; the same code runs standalone (`npm run dev`, port 5004).

**It is a finished UI over fixtures, not a finished feature.** There is no drafting API. The AI streams and the
run, artefact and source reads have a real adapter over the SDK's `ApiClient`, switched on by the runtime flag
`drafting.ai.live` (default off).

## 2. Status

| Area | State |
|---|---|
| Version | `package.json` is `0.0.0`; nothing is tagged |
| Git | Five local commits on `feat/llm-drafting-screens` after `5e5cc82` (tests and guards, TanStack and telemetry, CI and Node 26, local stack, docs). **Not pushed.** `main` has PRs #2, #8, #10, #12, #13 |
| Platform packages | `@bcbp-solutions-fzc-llc/*` pinned to web-shell's `1.0.0-alpha.12`. Deploy web-shell `0.8.0` or later first (it grants the permissions this remote checks) |
| Tests | 741 pass (unit, integration with axe, contract, e2e); coverage 98.8% statements, 96.1% branches, 98.4% functions, 99.4% lines (gate: 95% on all four) |
| Other suites | Smoke (20, against the nginx image) and browser (Playwright, Chromium, Firefox, WebKit, 27) pass locally |
| CI | `ci.yml`, `validate-*`, `changelog-check.yml`, `release.yml`. **It has never run**: GitHub does not start jobs because the account's payments are blocked |
| Audit | `npm audit --omit=dev`: 0 vulnerabilities (checked 2026-12-19) |

## 3. Start here (commands)

```bash
export NODE_AUTH_TOKEN=$(gh auth token)     # read:packages; needed by npm ci and docker build
npm ci
npm run dev                                 # http://localhost:5004
npm test                                    # unit, integration, contract, e2e
npm run test:ci                             # coverage and the 95% gate
npm run lint && npm run typecheck && npm run arch-lint
npm run build && npm run budget             # build, then the bundle budget
npm run test-browser                        # after a build; Playwright, three engines
docker compose up --build -d                # the image behind Envoy and a mock R&G: http://127.0.0.1:18084/drafting
docker compose down
```

One test: `npx vitest run test/unit/application/generationSession.test.ts -t "replay"`.

## 4. What is built (and where)

| Layer | Path | Note |
|---|---|---|
| Composition root | `src/app/` | `App.tsx` (query client), `providers/dependencies.ts` (the only place adapters are wired and the AI flag is read), `routes/DraftingRoutes.tsx` |
| Presentation | `src/presentation/` | Pages, components, `features/` hooks (`useAsync`, `useLoadable` over TanStack Query; `useRun`, `useSearch`) |
| Application | `src/application/` | Ports and use cases; `GenerationSession` holds the stream rules |
| Domain | `src/domain/` | Entities and rules, no React |
| Infrastructure | `src/infrastructure/` | `api/` (real adapters), `fixtures/` (default), `telemetry/` (metrics, logs, traces through the SDK) |
| Strings | `src/app/configuration/locales/*.json` | Every UI string is a key; English only |

## 5. Decisions made in this work (read before changing them)

| Decision | Why | Where |
|---|---|---|
| TanStack Query for server-state reads | The architecture constitution requires it; `mfe-tender` and `mfe-dashboard` use it. AI streams and the session store are **not** queries | `useAsync.ts`, `useLoadable.ts`, ADR 0001 |
| Reads retry once, only for network errors and 5xx | A 4xx is an answer. Each attempt is reported, so a retried load counts one error then one success | `createQueryClient` in `App.tsx` |
| Query cache is emptied when the workspace in the URL changes | Keys carry no workspace; a remote that is not remounted must not show another workspace's draft | `WorkspaceCacheGuard` |
| Logs, metrics and traces only through the SDK | Observability standard; enforced by `no-sdk-duplicates` | `src/infrastructure/telemetry/`, `docs/observability/logs-and-traces.md` |
| No SDK re-implementation | A scan fails on a name that collides with an SDK export. Kept on purpose and recorded with reasons: `describeProblem`, `useDismiss`/`useFocusTrap`, `useRun` polling, `camelize`/`snakeize`, the replay wait, frame parsing, `toRunEvent` | `docs/architecture/assessment.md` |
| Layer rules enforced three ways | `eslint`, `dependency-cruiser` (`.dependency-cruiser.cjs`) and `layer-rules.test.ts` | ADR 0010 |
| Node 26 | Matches `mfe-tender`; the builder image was the non-LTS `node:25` | `.nvmrc`, Dockerfile (digest-pinned), workflows |

## 6. Test layers

`test/unit` (incl. guards: `layer-rules`, `no-sdk-duplicates`, `i18n-catalog`, `arch-lint`, `hardcoded-text`),
`test/integration` (axe over 9 screens and 3 not-found states), `test/contract` (shell menu links, `./App` takes no
props, one SDK version, manifest integrity), `test/e2e`, `test/smoke` (image), `test/browser` (Playwright),
`test/unit/mock` (the mock API against the real adapters' mappers). Detail: [`test/README.md`](../test/README.md).

## 7. Local stack

`docker-compose.yml` runs three services: `drafting` (the production image, read-only, not published), `gateway`
(Envoy v1.34.1, `dev/envoy/envoy.yaml`, the only published port `127.0.0.1:18084`) and `mock-rg`
(`scripts/mock-rg-api.mjs`, in memory, the fixtures' ids). `/api/*` goes to the mock, `/otel/*` answers 204, the rest
to the image. `config/runtime.compose.json` turns `drafting.ai.live` on. In the mock, a prompt containing `quota`,
`missing`, `error`, `drop`, `refuse`, `supported` or `conflict` selects that AI case.

The smoke suite targets the image alone (it expects nginx's 404 for `/api` and `/otel`); run it through CI's
`bash .github/scripts/smoke-tests.sh`, not against the compose stack.

## 8. Open items

**Blocking production**

| # | Item | Needs |
|---|---|---|
| 1 | **No drafting API.** Sections, approvals and Tender ids are fixtures; Insert and Replace change only the session | Tender's draft write carrying `artefact_id` / `artefact_version_id` (LLD §15 #4) |
| 2 | **The live adapter has never run against a real R&G** | R&G deployed with a Model Gateway; web-shell's stream deployment items; confirm the assumed contracts in LLD §15 #2 (A-9 shape, A-7 path, `missed_items`, `citation_map`) |
| 3 | **CI has never run**, so the new `browser` job, the Node 26 build and smoke-in-CI are unproven | Unblock GitHub billing; secret `NVD_API_KEY`; make the checks required on `main` |
| 4 | **Unpushed work** | Push the branch and open a PR into `main` (the `[Unreleased]` lines are already in `CHANGELOG.md`) |
| 5 | **Not verified inside the real web-shell** | Run it in the shell at `0.8.x` or later. Confirm whether the shell remounts the remote on a workspace switch (the cache guard makes either safe) |

**Smaller**

- Approval link contrast is about 4.2:1 (white on `#8b5cf6`), below AA 4.5:1. Needs a design decision. The browser test is marked `test.fail()` until fixed.
- Gateway deny codes (401/403) on R&G calls read as `INTERNAL_ERROR` in `describeProblem`; the SDK has `gatewayDenyCode`/`problemMessage`. Written up for platform-reactcommon, not yet sent.
- Alerts, dashboards and SLOs are proposals in `docs/observability/metrics.md`; the platform owns them.
- Only English. The three largest files are 497 to 610 lines (`SectionWorkspacePage`, `AskAiDrawer`, `GenerationDashboardPage`).
- Fixture and scripted-AI code ships in the production bundle behind the flag (ADR 0007).
- Product items waiting on others: outline editor, Cancel and Resume (W-3 to W-7), Domain Profile labels, disclaimer text, replayed answers, "Compare with previous" (LLD §15 #5 to #10).
- `npm outdated` was not run (needs the token in the shell).

## 9. Rules that bite

Do not break these (full list in `CLAUDE.md`): AI streams only through `GenerationStream` / `ApiClient.stream()`;
no `fetch` readers, tokens, raw browser storage or unsafe HTML; access by permission (`use:ai-drafting`), never by role;
the container contract (name `drafting`, `./App` takes no props, async-only `splitChunks`) and the fixture ids web-shell
links to (`sections/sec-methodology?mode=draft`, `generate/gen-tech-1`, the approve route); coverage gate stays 95%;
`dist/` is never committed; sibling repos are read-only. Never commit or push unless asked; never merge with `--admin`.

## 10. Suggested next steps

1. Push the branch and open a PR into `main` (five commits, one per concern; review them in order).
2. Unblock billing and let CI run once; fix what it finds.
3. Fix the contrast colour.
4. Deploy web-shell `0.8.x`, run this remote in it, and check the workspace switch.
5. Stand up R&G in staging and turn `drafting.ai.live` on there; settle LLD §15 #2.
6. Agree Tender's persistence contract (#4) and replace the repository fixtures.

## 11. Where things are documented

| Topic | File |
|---|---|
| Rules and layout | [`.claude/CLAUDE.md`](../.claude/CLAUDE.md), [`architecture.md`](../.claude/architecture.md), [`operations.md`](../.claude/operations.md) |
| Contract, flows, open items | [`lld/mfe-drafting-lld.md`](lld/mfe-drafting-lld.md) |
| Diagrams, invariants, failure domains | [`../ARCHITECTURE.md`](../ARCHITECTURE.md) |
| ADRs 0001 to 0010 | [`architecture/adr/`](architecture/adr/README.md) |
| Constitution assessment, SDK-reuse table | [`architecture/assessment.md`](architecture/assessment.md) |
| Metrics, logs and traces | [`observability/metrics.md`](observability/metrics.md), [`observability/logs-and-traces.md`](observability/logs-and-traces.md) |
| Release, coverage gate, image scan | [`runbook-release.md`](runbook-release.md), [`runbook-coverage-gate.md`](runbook-coverage-gate.md), [`runbook-image-scan.md`](runbook-image-scan.md) |
