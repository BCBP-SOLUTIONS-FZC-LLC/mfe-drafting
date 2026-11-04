# Architecture

`mfe-drafting` is the Module Federation remote **`app4`**. The shell (`web-shell`, container `app1`) loads `remoteEntry.js` and renders `./App`. This process does not authenticate users and does not call a backend. Section, approval, and generation rows are fixtures in the bundle. Tender screens C1–C8 / C12–C17 are owned by `mfe-tender` (`app3`).

Diagram sources live in [docs/architecture/mermaid/](docs/architecture/mermaid). The fences below match those files.

## Layers

```mermaid
flowchart TB
    host["web-shell app1\nloads remoteEntry.js"]
    app["src/App.tsx\nexpose ./App"]
    shell["AppShellLayout\nsearch, theme, logout"]
    pages["Overview / C9 workspace\nC10 approve / C11 generate"]
    data["src/mocks/drafting.ts\nfixture data"]
    nginx["nginx :8080\n/healthz / remoteEntry.js"]

    host --> app
    app --> shell
    shell --> pages
    pages --> data
    nginx --> app
```

> Source: `docs/architecture/mermaid/layer-model.mmd`

| Module | Responsibility |
|---|---|
| `src/main.tsx` | Applies the stored theme, then mounts `<App />` on `#app`. Throws if `#app` is missing. Used when this repo is the page. The shell imports `./App` and does not run `main.tsx` |
| `src/App.tsx` | Contract props `userLabel?` and `onLogout?`. Picks embedded or standalone routing |
| `src/layouts/AppShellLayout.tsx` | Sidebar (Drafting after Tenders), search, theme. Publishes `{ search }` on the outlet context |
| `src/pages/DraftingHomePage.tsx` | Entry cards into section, generation, and approval flows |
| `src/pages/SectionWorkspacePage.tsx` | C9 three-panel draft editor / review decision; claim, gap, conflict UX |
| `src/components/drafting/AskAiDrawer.tsx` | C9a right drawer: actions, streaming, verified output, quota exhausted |
| `src/pages/ApproveSignPage.tsx` | C10 evidence score, PDF preview mock, MFA, invalidation |
| `src/pages/GenerationDashboardPage.tsx` | C11 outline approval, progress bars, suspended quota |
| `src/mocks/drafting.ts` | Fixture section, approval record, generation job |
| `src/theme/themeMode.ts` | `bcbp.appTheme` and `bcbp.themeMode` in `localStorage` |
| `nginx/default.conf` | Port 8080, `/healthz`, no-cache federation files |

Shared singletons, declared in `module-federation.config.ts`: `react` `^19.3.0`, `react-dom` `^19.3.0`, `react-router-dom` `^7.18.4`. The shell must provide the same ranges. CSS is bundled with the expose (`bundleAllCSS: true`).

## Routing

```mermaid
flowchart TD
    start["App props\nuserLabel, onLogout"]
    embedded{"Already inside\na router?"}
    relative["Index: DraftingHomePage\nsections / approve / generate"]
    browser["BrowserRouter"]
    drafting["/t/:slug/drafting/* → same pages"]
    root["/ and * → /t/demo/drafting"]

    start --> embedded
    embedded -->|yes| relative
    embedded -->|no| browser
    browser --> drafting
    browser --> root
    root --> drafting
```

> Source: `docs/architecture/mermaid/routing.mmd`

`useInRouterContext()` is the branch. The shell owns `/t/:slug/drafting/*`, so the remote's routes are relative (`/`, `sections/:sectionId`, `approve/:deliverableId`, `generate/:jobId`). Opened alone, `BrowserRouter` redirects `/` and unknown paths to `/t/demo/drafting`.

Sidebar links are absolute under `/t/demo/drafting/...`, which matches both modes.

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

Evidence grade badges sit above draft/review/approval content so quality is visible before body text.

## Logout and theme

`onLogout` from the shell runs as-is. The default, used in standalone mode, is `window.location.assign` of `VITE_APP1_URL` with one trailing slash removed. The default value is `http://localhost:5001`. It is read at click time from `import.meta.env`, which Vite inlines at build time.

Theme keys:

| Key | Values |
|---|---|
| `bcbp.appTheme` | `light`, `dark`, or a daisyUI theme id |
| `bcbp.themeMode` | `light` or `dark`, written only for Aura themes |

`readStoredAppTheme` prefers `bcbp.appTheme`, then `bcbp.themeMode`, then `light`.

## Browser storage

| Key | Store | Contents |
|---|---|---|
| `bcbp.appTheme` | `localStorage` | Theme id |
| `bcbp.themeMode` | `localStorage` | `light` or `dark` |

No tokens are written. Search text stays in React state.

## Image

`Dockerfile` builds with Node 22 and copies `dist` into `nginxinc/nginx-unprivileged`. `USER 101`. Listen 8080. Build args that affect the bundle: `VITE_APP1_URL` (default `http://localhost:5001`), plus `BUILD_VERSION` and `SOURCE_DATE_EPOCH` for labels and reproducibility.

`.dockerignore` excludes `.env`, so a value has to be a build arg. `VITE_APP1_URL` is declared as an `ARG`, which avoids baking an empty logout URL.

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

- Expose path is `./App` and the container name is `app4`.
- Shared `requiredVersion` ranges match web-shell.
- `onLogout` is optional. The fallback URL is build-time only.
- `/healthz` returns `ok` on port 8080.
- Coverage gate is 95% on all four metrics, enforced by `.github/scripts/coverage-gate.mjs`.

## Testing

Vitest does not load `vite.config.ts`, so the federation plugin is not in the test runner. End-to-end tests render `<App />` inside `MemoryRouter` for the embedded branch and alone for `BrowserRouter`.

## Threat notes

| Item | Note |
|---|---|
| `VITE_APP1_URL` | Fixed at build. Logout is an open navigation to that origin. Do not take it from the query string |
| `localStorage` theme | Any script in the page origin can read it. It is not a credential |
| Mock data | Includes sample names and emails. They are not accounts |
| Remote execution | The shell runs this bundle in the shell origin. A substituted `remoteEntry.js` is the shell's supply-chain problem; this image is signed when release CI is wired (see [VERSIONING.md](VERSIONING.md)) |

## Decisions

| Decision | Why |
|---|---|
| Custom chrome inside the remote | The shell passes only `userLabel` and `onLogout`. Drafting navigation lives here |
| Relative routes when embedded | The shell already mounted `/t/:slug/drafting/*` |
| C9–C11 in this remote | Matches product ownership; Tender stays in `app3` |
| Evidence badge above content | UX rule: grade visible before draft text on review and approval |
| Coverage script instead of a Vitest threshold | Same gate the shell and dashboard use, overridable with `COVERAGE_THRESHOLD` |

## Documentation

[docs/README.md](docs/README.md) indexes the pipeline map and the runbooks.
