# Operations

## Commands

| Command | What it does |
|---|---|
| `export NODE_AUTH_TOKEN=$(gh auth token)` | GitHub Packages token for `@bcbp-solutions-fzc-llc/*` (`read:packages`; `gh auth refresh -s read:packages` if needed) |
| `npm ci` | Install from the lockfile |
| `npm run dev` | Dev server, port 5004 (`strictPort`), CORS open for the shell, no HMR or live reload: reload the shell by hand |
| `npm test` | Vitest once |
| `npm run test-unit` / `test-integration` / `test-contract` / `test-e2e` | One Vitest layer |
| `npm run test-smoke` | GET-only checks of a served image; `SMOKE_BASE_URL=http://127.0.0.1:18080` (see `test/smoke/README.md`) |
| `npm run test-browser` | Playwright, three engines, on `dist/`: `npm run build` first; `-- --project=webkit` for one |
| `npm run test:coverage` | With the v8 report |
| `npm run test:ci` | Coverage + the 95% gate; what CI runs |
| `npm run lint` | ESLint (platform rules, React hooks) |
| `npx tsc --noEmit` | Typecheck (also the first step of `npm run build`) |
| `npm run build` | `tsc`, empty `dist/`, both Rsbuild environments, `dist/remote-manifest-entry.json` |
| `npm run preview` | Serve the production build on port 5004 |
| `npm run hooks:install` | Copy `.githooks/pre-commit` into `.git/hooks` (secret files, workflow entities, image pin, typecheck) |
| `docker build --secret id=npm_token,env=NODE_AUTH_TOKEN -t mfe-drafting:dev .` | The image; run with `-p 18084:8080`, `GET /healthz` → `ok` |

Port 5004 may already be taken on this machine by another process; preview on another port rather than killing it.

## Trying the AI streams

| Goal | How |
|---|---|
| A scripted case, standalone | `http://localhost:5004/drafting/sections/sec-methodology?aiCase=<scenario>` (`normal`, `supported`, `notGraded`, `blocking`, `refusal`, `errorFrame`, `drop`, `degraded`, `clamped`, `factConflict`, `secondDraft`, `noCitationMap`, `requiredInputMissing`, `quota`, `notPermitted`, `keyConflict`, `overBudget`). Inside the shell the URL is ignored |
| The real adapter | Set `"flags": { "drafting.ai.live": true }` in the environment's `runtime.json` (or a tenant feature flag). It needs R&G reachable at `/api/v1/*`, and real Tender Section ids (the section ids are fixtures today). web-shell's dev server proxies R&G (`DEV_LLM_*`) |
| Turn a whole environment's drafting off | web-shell's kill switch: flag `remote.drafting.disabled` or `remotes.killSwitch`. Not this repo's |

## CI (`.github/workflows/`)

Copied from `mfe-operator` and retargeted; it adds a `browser` job (Playwright's image, three engines) and runs the smoke suite inside `smoke`. `validate-quality` runs `arch-lint` and `typecheck`; `validate-test` runs the bundle budget.

| Job (check) | Gate |
|---|---|
| `Validate / Test / test` | `npm ci`, `npm run test:coverage`, the 95% gate (`coverage-gate.mjs`), `npm run build` (includes `tsc`) |
| `Validate / Quality / quality` | `npm run lint`, no HTML entities or CRLF in workflows and scripts, digest-pinned `FROM`, `.dockerignore`, `npm audit --omit=dev --audit-level=high` |
| `Validate / Dependencies / dependency-scan` | OWASP Dependency-Check on `package-lock.json`, CVSS ≥ 7 fails; suppressions only in `config/dependency-check-suppressions.xml`; needs the secret `NVD_API_KEY` |
| `Build image (cache)` | Hadolint, then a cached `linux/amd64` build |
| `Trivy CVE scan` | CRITICAL / HIGH / UNKNOWN unfixed fail; `.trivyignore` for allow-listed CVEs |
| `Smoke tests` | Size ≤ 200 MB, `/healthz`, `/`, `remoteEntry.js` defines `__platform_mfe_drafting`, no `.map` files, nested-route assets, SPA rule, `/config/runtime.json`, manifest integrity, security headers |
| `PR summary` | One comment with the results |
| `Push image → GHCR` | Push to `main` / `master` only, after every gate: provenance, SBOM, Cosign keyless signature |
| `changelog` | `CHANGELOG.md` touched when `src/`, deps, Dockerfile, nginx, `rsbuild.config.ts` or `index.html` changed |
| `release.yml` | Tag `vX.Y.Z`: validate, changelog entry, bundle, image, GitHub Release |

Needs: the secret `NVD_API_KEY`; the repository's read access on the `@bcbp-solutions-fzc-llc/*` packages (Package settings → Manage Actions access); optionally `CI_REPO_READ_TOKEN`; the Dependabot secret `PACKAGES_READ_TOKEN`. As of 2026-12-18 GitHub does not start jobs because the account's payments failed; that is not a code failure. Run `npm run lint`, `npm run test:ci` and `npm run build` locally before pushing.

## Release

Not released yet (`0.0.0`, no tag). Order when it is: merge to `main`, deploy web-shell (SDK alpha.12), then the remote. A remote built on alpha.12 is refused by an older shell. Rules: [`VERSIONING.md`](../VERSIONING.md), [`docs/runbook-release.md`](../docs/runbook-release.md).

## Runtime config

The image serves `/config/runtime.json` from `public/config/runtime.json` unless the environment mounts its own. Used here: `auth.signInUrl` (standalone logout) and `flags["drafting.ai.live"]`. Inside the shell the shell's config applies. The dev server serves `config/runtime.local.json`.

## Coverage gate

`.github/scripts/coverage-gate.mjs` reads `coverage/coverage-summary.json`. `COVERAGE_THRESHOLD` overrides it locally only. A red gate: [`docs/runbook-coverage-gate.md`](../docs/runbook-coverage-gate.md).

## Branches and PRs

PR #2 (initial remote), #8 (quota notice), #10 (section version number, citation map, first byte), #12 (C9b sources, clickable markers) and #13 (changelog fix) are merged. Branch from `main`. Commit and push only when asked. Never merge with `--admin` unless the user says so.

## Claude Code settings

This folder holds guidance only (`CLAUDE.md`, `architecture.md`, `operations.md`). There is no `settings.json`, hook or agent here yet; `mfe-dashboard/.claude` has a `post-edit.sh` hook if one is wanted later.
