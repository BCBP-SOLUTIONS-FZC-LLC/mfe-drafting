# Architecture

`mfe-drafting` is the Module Federation remote **`app4`**. The shell (`web-shell`, container `app1`) loads `remoteEntry.js` and renders `./App`. This process does not authenticate users and does not call a backend. Section, approval, and generation rows are fixtures in the bundle. Tender screens C1–C8 / C12–C17 are owned by `mfe-tender` (`app3`).

Diagram sources live in [docs/architecture/mermaid/](docs/architecture/mermaid). The fences below match those files.

## Layers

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

| Module | Responsibility |
|---|---|
| `src/app/bootstrap/main.tsx` | Applies the stored theme, then mounts `<App />` on `#app`. Throws if `#app` is missing. Used when this repo is the page. The shell imports `./App` and does not run `main.tsx` |
| `src/app/App.tsx` | Exposed `./App`. Contract props `userLabel?` and `onLogout?`. Picks embedded or standalone routing and provides use cases |
| `src/app/layouts/AppShellLayout.tsx` | Sidebar (Drafting after Tenders), search, theme. Publishes `{ search }` on the outlet context |
| `src/presentation/pages/DraftingHomePage.tsx` | Entry cards into section, generation, and approval flows |
| `src/presentation/pages/SectionWorkspacePage.tsx` | C9 three-panel draft editor / review decision; claim, gap, conflict UX |
| `src/presentation/components/drafting/AskAiDrawer.tsx` | C9a right drawer: actions, streaming, verified output, quota exhausted |
| `src/presentation/pages/ApproveSignPage.tsx` | C10 evidence score, PDF preview mock, MFA, invalidation |
| `src/presentation/pages/GenerationDashboardPage.tsx` | C11 outline approval, progress bars, suspended quota |
| `src/infrastructure/fixtures/snapshot.ts` | Fixture sections, approval record, generation jobs |
| `src/domain` | Section rules and the `DraftingRepository` contract. Pages call use cases, not this storage |
| `src/presentation/theme/themeMode.ts` | Applies the theme on the document. The SDK storage keys live in `src/infrastructure/storage/themePreference.ts` |
| `nginx/default.conf` | Port 8080, `/healthz`, no-cache federation files |

Shared singletons come from the shell through `pluginPlatform` in `rsbuild.config.ts`: React, React DOM, and the platform SDK. CSS is emitted with the expose.

## Routing

```mermaid
flowchart TD
    start["App props\nuserLabel, onLogout"]
    embedded{"Already inside\na router?"}
    relative["Index: DraftingHomePage\nsections / approve / generate"]
    browser["BrowserRouter"]
    drafting["/drafting/* under workspace basename"]
    root["* → /drafting"]

    start --> embedded
    embedded -->|yes| relative
    embedded -->|no| browser
    browser --> drafting
    browser --> root
    root --> drafting
```

> Source: `docs/architecture/mermaid/routing.mmd`

`useInRouterContext()` is the branch. Opened alone, `BrowserRouter` uses the SDK workspace basename (`/t/<slug>` from the current URL) and serves `/drafting/*`. Anything else redirects to `/drafting`. Inside a router that already mounted this remote, the same pages are relative (`index`, `sections/:sectionId`, `approve/:deliverableId`, `generate/:jobId`).

In-app links are `/drafting/...`, so the basename is applied once. Sidebar entries for Dashboard and Tenders call the SDK `navigate(appId, path)` so the shell's router moves between remotes. Each screen calls `useRouteTemplate` with its `/t/:slug/drafting…` template.

## Drafting navigation

```mermaid
flowchart LR
    home["Overview"]
    section["C9 Section workspace"]
    askAi["C9a Ask AI drawer"]
    approve["C10 Approve & sign"]
    generate["C11 Generation"]

    home --> section
    section --> askAi
    home --> approve
    home --> generate
```

> Source: `docs/architecture/mermaid/drafting-nav.mmd`

Evidence tier badges (Supported, Partly supported, Insufficient evidence, Not graded) sit above draft/review/approval content so quality is visible before body text.

## Logout and theme

`onLogout` from the shell runs as-is. The default, used in standalone mode, is `window.location.assign` of `auth.signInUrl` from `/config/runtime.json`, with one trailing slash removed. Without that field, logout reloads the page root.

Theme keys:

| Key | Values |
|---|---|
| `bcbp.appTheme` | `light`, `dark`, or a daisyUI theme id |
| `bcbp.themeMode` | `light` or `dark`, written only for Aura themes |

`readStoredAppTheme` prefers `bcbp.appTheme`, then `bcbp.themeMode`, then `light`.

## Browser storage

Theme keys `appTheme` and `themeMode` are written through the platform SDK `storage('drafting')`, which namespaces them per workspace and clears them on logout. Standalone mode, before sign-in, does not persist a theme. No tokens are written. Search text stays in React state. The drafting session is in memory and resets on reload.

## Image

`Dockerfile` builds with Node 22 and copies `dist` into `nginxinc/nginx-unprivileged`. `USER 101`. Listen 8080. `BUILD_VERSION` and `SOURCE_DATE_EPOCH` are labels. Logout is not a build arg: each environment mounts `/config/runtime.json`.

`.dockerignore` excludes `.env`. Nothing environment-specific is compiled into the bundle.

## Failure domains

| Failure | What the user sees |
|---|---|
| Unknown `:sectionId` | “Section not found.” |
| Version conflict (simulated) | Modal with View Diff / Merge / Discard Mine |
| AI quota exhausted | Drawer “AI Credits Exhausted” / generation paused panel |
| Approval content change (simulated) | Warning banner + Review Latest |
| `#app` missing in standalone bootstrap | `main.tsx` throws before render |
| Shell and remote React ranges diverge | Federation fails in the shell; this repo cannot detect that at build time |

## Invariants

- Expose path is `./App` and the container name is `drafting`.
- Shared `requiredVersion` ranges match web-shell.
- `onLogout` is optional. The fallback URL is `auth.signInUrl` from `/config/runtime.json`.
- `/healthz` returns `ok` on port 8080.
- GitHub Actions runs lint, the typecheck, and `npm run test:ci` (the 95% coverage gate).

## Testing

End-to-end tests render `<App />` inside `MemoryRouter` for the embedded branch and alone for `BrowserRouter`.

## Threat notes

| Item | Note |
|---|---|
| `auth.signInUrl` | Read at runtime from `/config/runtime.json`. Logout is an open navigation to that origin. Do not take it from the query string |
| Theme preference | Stored with the SDK `storage('drafting')` keys `appTheme` and `themeMode`. It is not a credential |
| Mock data | Includes sample names and emails. They are not accounts |
| Remote execution | The shell runs this bundle in the shell origin. A substituted `remoteEntry.js` is the shell's supply-chain problem; this image is signed when release CI is wired (see [VERSIONING.md](VERSIONING.md)) |

## Decisions

| Decision | Why |
|---|---|
| Custom chrome inside the remote | The shell passes only `userLabel` and `onLogout`. Drafting navigation lives here |
| `/drafting/*` plus workspace basename | Same shape as the dashboard remote: the shell's `/t/<slug>` prefix is applied once |
| C9–C11 in this remote | Matches product ownership; Tender stays in `app3` |
| Evidence badge above content | UX rule: grade visible before draft text on review and approval |
| Coverage script instead of a Vitest threshold | Same gate the shell and dashboard use, overridable with `COVERAGE_THRESHOLD` |

## Documentation

[docs/README.md](docs/README.md) indexes the pipeline map and the runbooks.
