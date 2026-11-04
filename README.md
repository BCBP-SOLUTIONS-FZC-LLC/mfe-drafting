# mfe-drafting

Section drafting, AI assist, approval/sign, and automated generation remote for the BCBP shell. Module Federation name **`app4`**. The shell (`web-shell`, container `app1`) loads `remoteEntry.js` and mounts `./App`. This repo does not sign users in. Tender screens C1–C8 / C12–C17 belong to `mfe-tender` (`app3`).

`package.json` is private. Consume the GHCR image or the release tarball. Do not `npm install` this package. Versioning rules are in [VERSIONING.md](VERSIONING.md).

## Mental model

| Piece | Role |
|---|---|
| `src/App.tsx` | Exposed module. Relative routes when a router already exists, otherwise its own `BrowserRouter` |
| `src/layouts/AppShellLayout.tsx` | Sidebar (Drafting after Tenders), search, theme, logout |
| `src/pages/DraftingHomePage.tsx` | Overview links into C9–C11 |
| `src/pages/SectionWorkspacePage.tsx` | C9 draft/review workspace, unsupported claims, gaps, version conflict |
| `src/components/drafting/AskAiDrawer.tsx` | C9a Ask AI (stream → verify → quota) |
| `src/pages/ApproveSignPage.tsx` | C10 approve & sign, MFA, invalidation |
| `src/pages/GenerationDashboardPage.tsx` | C11 outline approval, progress, suspended quota |
| `src/mocks/drafting.ts` | Fixture sections, approval, generation job |
| `src/theme/` | Aura light/dark and daisyUI themes in `localStorage` |
| `nginx/default.conf` | Static host for the production image |

Props the shell may pass:

| Prop | Meaning |
|---|---|
| `userLabel` | Display name or email. Default `User` |
| `onLogout` | Called from the sidebar and the user menu. When omitted, the browser goes to `VITE_APP1_URL` |

## Routes

Mounted under `/t/:slug/drafting/*`:

| Screen | Path |
|---|---|
| Overview | `/t/:slug/drafting` |
| C9 Section workspace | `/t/:slug/drafting/sections/:sectionId?mode=draft\|review` |
| C10 Approve & sign | `/t/:slug/drafting/approve/:deliverableId` |
| C11 Generation | `/t/:slug/drafting/generate/:jobId` |

| How it is opened | Paths |
|---|---|
| Inside the shell | Relative routes under the shell's `/t/:slug/drafting/*` |
| Alone (`npm run dev`) | `/` and unknown paths redirect to `/t/demo/drafting` |

Dev server: `http://localhost:5004` (`strictPort`). The image listens on **8080**.

## Federation

`module-federation.config.ts`:

- name `app4`, file `remoteEntry.js`, expose `./App` from `src/App.tsx`
- `bundleAllCSS: true`
- shared singletons: `react` `^19.3.0`, `react-dom` `^19.3.0`, `react-router-dom` `^7.18.4`

Those ranges must stay aligned with web-shell.

## nginx

| Path | Behaviour |
|---|---|
| `GET /healthz` | `200` and body `ok` |
| `GET /` | SPA document (`id="app"`) |
| `GET /remoteEntry.js`, `GET /mf-manifest.json` | `Cache-Control: no-cache` |
| `/assets/*` | immutable, 1 year |
| anything else | `try_files` back to `index.html` |

## Repository layout

```
src/App.tsx                      exposed remote
src/main.tsx                     standalone bootstrap (#app)
src/layouts/                     shell chrome
src/pages/                       C9–C11 screens
src/components/drafting/         Ask AI drawer and shared UI
src/mocks/drafting.ts            fixtures
src/theme/                       localStorage theme
module-federation.config.ts
nginx/default.conf
.githooks/                       pre-commit
test/                            Vitest unit and e2e
docs/                            pipeline map and runbooks
```

## Local setup

Node **22**. From this directory:

```bash
npm ci
npm run hooks:install
npm run dev
```

Open `http://localhost:5004`. You land on `/t/demo/drafting`. Logout without an `onLogout` prop navigates to `http://localhost:5001` unless you set `VITE_APP1_URL`.

The shell, when you want them together, expects this remote on port **5004** (`VITE_APP4_URL`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Vite on port 5004 |
| `npm run build` | `tsc` and production bundle |
| `npm test` | Vitest once |
| `npm run test:coverage` | Vitest with the v8 report |
| `npm run test:ci` | Coverage plus the 95% gate (`.github/scripts/coverage-gate.mjs`) |
| `npm run hooks:install` | Copy `.githooks/pre-commit` into `.git/hooks` |
| `npm run preview` | Preview the production build on port 5004 |

## Tests

Vitest 5, happy-dom, Testing Library. `vitest.config.ts` does **not** load the federation plugin. Layers:

| Directory | What it exercises |
|---|---|
| `test/unit` | Theme bootstrap via `main.tsx` |
| `test/e2e` | Overview, section workspace, Ask AI, review decision, approve/MFA, generation outline |

The gate requires **95%** statements, branches, functions, and lines on `src/**/*.{ts,tsx}`. Thresholds are not in the Vitest config. `COVERAGE_THRESHOLD` overrides the gate locally. CI does not set it.

## Environment

| Variable | When | Default |
|---|---|---|
| `VITE_APP1_URL` | Build time. Logout target when `onLogout` is omitted. Dockerfile `ARG` | `http://localhost:5001` |

Set the GitHub Actions variable of the same name for any image that should return to a real shell. The value is compiled into the bundle and is public.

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
