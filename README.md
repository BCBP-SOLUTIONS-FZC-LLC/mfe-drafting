# mfe-drafting

Section drafting, AI assist, approval/sign, and automated generation remote for the BCBP shell. Remote name **`drafting`** (`pluginPlatform({ role: 'remote', name: 'drafting' })`). The shell (`web-shell`, container `app1`) loads `remoteEntry.js` and mounts `./App`. This repo does not sign users in. Tender screens C1–C8 / C12–C17 belong to `mfe-tender` (`app3`).

`package.json` is private. Consume the GHCR image or the release tarball. Do not `npm install` this package. Versioning rules are in [VERSIONING.md](VERSIONING.md).

## Mental model

| Piece | Role |
|---|---|
| `src/app/App.tsx` | Exposed module. Relative routes when a router already exists, otherwise its own `BrowserRouter` |
| `src/app/layouts/AppShellLayout.tsx` | Sidebar (Drafting after Tenders), search, theme, logout |
| `src/presentation/pages/DraftingHomePage.tsx` | Overview links into C9–C11 |
| `src/presentation/pages/SectionWorkspacePage.tsx` | C9 draft/review workspace, unsupported claims, gaps, version conflict |
| `src/presentation/components/drafting/AskAiDrawer.tsx` | C9a Ask AI (stream → verify → quota) |
| `src/presentation/pages/ApproveSignPage.tsx` | C10 approve & sign, MFA, invalidation |
| `src/presentation/pages/GenerationDashboardPage.tsx` | C11 outline approval, progress, suspended quota |
| `src/infrastructure/fixtures/snapshot.ts` | Fixture sections, approval, generation job |
| `src/presentation/theme/` | Aura light/dark and daisyUI themes. The choice is stored through the SDK |
| `nginx/default.conf` | Static host for the production image |

Props the shell may pass:

| Prop | Meaning |
|---|---|
| `userLabel` | Display name or email. Default `User` |
| `onLogout` | Called from the sidebar and the user menu. When omitted, the browser goes to `auth.signInUrl` from `/config/runtime.json` |

## Routes

The remote's own routes are `/drafting/*`. The workspace basename (`/t/<slug>`, from the SDK) is applied once, so a signed-in workspace sees `/t/<slug>/drafting/…`.

| Screen | Path under the basename |
|---|---|
| Overview | `/drafting` |
| C9 Section workspace | `/drafting/sections/:sectionId?mode=draft\|review` |
| C10 Approve & sign | `/drafting/approve/:deliverableId` |
| C11 Generation | `/drafting/generate/:jobId` |

| How it is opened | Paths |
|---|---|
| Inside the shell | Shell basename `/t/<slug>`, this remote's route `/drafting/*` |
| Alone (`npm run dev`) | `/` and unknown paths redirect to `/drafting`. A URL already under `/t/<slug>/` keeps that workspace as the basename |

Dev server: `http://localhost:5004` (`strictPort`). The image listens on **8080**.

## Federation

`rsbuild.config.ts` (`pluginPlatform`, role `remote`):

- name `drafting`, file `remoteEntry.js`, expose `./App` from `src/app/App.tsx`
- React, React DOM, and the platform SDK are strict singletons supplied by the shell

## nginx

| Path | Behaviour |
|---|---|
| `GET /healthz` | `200` and body `ok` |
| `GET /` | SPA document (`id="app"`) |
| `GET /remoteEntry.js` | `Cache-Control: no-cache` |
| `/assets/*` | immutable, 1 year |
| anything else | `try_files` back to `index.html` |

## Repository layout

```
src/app/App.tsx                  exposed remote
src/app/bootstrap/main.tsx       standalone bootstrap (#app)
src/app/layouts/                 shell chrome
src/presentation/pages/          C9–C11 screens
src/presentation/components/     Ask AI drawer and shared UI
src/application/                 use cases
src/domain/                      entities, rules, repository contract
src/infrastructure/fixtures/     session fixtures
src/presentation/theme/          theme applied on the page
rsbuild.config.ts
nginx/default.conf
.githooks/                       pre-commit
test/                            Vitest unit and e2e
docs/architecture/               constitution assessment and ADRs
```

## Local setup

Node **22**. From this directory:

```bash
npm ci
npm run hooks:install
npm run dev
```

Open `http://localhost:5004`. You land on `/drafting`. Logout without an `onLogout` prop navigates to `auth.signInUrl` in `config/runtime.local.json` (`http://localhost:5001/`).

The shell, when you want them together, loads this remote from `http://localhost:5004/remoteEntry.js` (name `drafting`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Rsbuild on port 5004 |
| `npm run build` | `tsc` and production bundle |
| `npm test` | Vitest once |
| `npm run test:coverage` | Vitest with the v8 report |
| `npm run test:ci` | Coverage plus the 95% gate (`.github/scripts/coverage-gate.mjs`) |
| `npm run hooks:install` | Copy `.githooks/pre-commit` into `.git/hooks` |
| `npm run preview` | Preview the production build on port 5004 |

## Tests

Vitest 5, happy-dom, Testing Library. Layers:

| Directory | What it exercises |
|---|---|
| `test/unit` | Theme bootstrap via `main.tsx` |
| `test/e2e` | Overview, section workspace, Ask AI, review decision, approve/MFA, generation outline |

The gate requires **95%** statements, branches, functions, and lines on `src/**/*.{ts,tsx}`. Thresholds are not in the Vitest config. `COVERAGE_THRESHOLD` overrides the gate locally. CI runs `npm run test:ci`.

## Environment

| Variable | When | Default |
|---|---|---|
| `auth.signInUrl` in `/config/runtime.json` | Runtime. Logout target when `onLogout` is omitted | page root (`/`) in the image; `http://localhost:5001/` in local dev |

Each environment mounts its own `runtime.json`. Nothing environment-specific is compiled into the bundle.

## Image

```bash
docker build -t mfe-drafting:dev .
docker run --rm -p 18084:8080 mfe-drafting:dev
```

`GET http://127.0.0.1:18084/healthz` returns `ok`. Map host port **18084** when something else already uses 8080.

Bases are digest-pinned in the Dockerfile (`node:22-bookworm`, `nginxinc/nginx-unprivileged:1.27-alpine`). The process runs as uid **101**.

Published name (when CI is wired): `ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting`. A Git tag `v0.1.0` becomes the image tag `0.1.0` (no `v`). See [VERSIONING.md](VERSIONING.md).

## CI

Push and pull request to `main` or `master`, plus `workflow_dispatch`, once workflows are present (same layout as `mfe-dashboard`). Markdown-only changes skip `ci.yml`. Job order and the release tag flow are in [docs/pipeline/README.md](docs/pipeline/README.md). Runbooks: [coverage](docs/runbook-coverage-gate.md), [image scan](docs/runbook-image-scan.md), [release](docs/runbook-release.md).

## Out of scope

Sign-in, token storage, Tender C1–C8 / C12–C17, and loading other remotes belong elsewhere. This repo does not deploy a cluster and has no Helm chart.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md).

## Related docs

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [CHANGELOG.md](CHANGELOG.md)
- [docs/README.md](docs/README.md)

## AI streams

Ask AI uses a fixture adapter unless the runtime flag `drafting.ai.live` is `true` (runtime config `flags`, or a tenant flag), in which case it calls Retrieval & Generation through the SDK's `ApiClient.stream()`. Standalone, `?aiCase=<scenario>` (see `SCENARIOS` in `src/infrastructure/fixtures/generationStream.ts`) picks the fixture case. Switching a whole environment off remains the shell's kill switch, `remote.drafting.disabled`.
