# Contributing

Changes land through a pull request. CI on `main` and `master` is the gate that publishes an image when workflows are present. This guide matches the local hook in `.githooks/pre-commit` and the same process as `mfe-dashboard`.

## Setup

Node **22**.

```bash
npm ci
npm run hooks:install
npm run test:ci
npm run build
```

`hooks:install` copies `.githooks/pre-commit` to `.git/hooks/pre-commit`. Run it again after that file changes. Git for Windows executes the hook with Bash. The hook does **not** run Vitest, Hadolint, Trivy, or the smoke script. Those stay in CI.

The hook rejects:

- a staged `.env` or `docker.local.env`
- HTML entities `&gt;`, `&lt;`, `&amp;` in `.github/workflows` or `.github/scripts`
- CRLF in `.github/scripts`, workflows, `Dockerfile`, `nginx/`, or `.githooks`
- a `FROM` line that is not `image:tag@sha256:…`
- a missing `.dockerignore`
- `npx tsc --noEmit` when `node_modules/typescript` is present

## What a change has to keep true

- Federation name stays `drafting`, the expose stays `./App`, and React stays a strict singleton from the shell (`rsbuild.config.ts`).
- `./App` takes no props. Adding a required prop is a breaking change ([VERSIONING.md](VERSIONING.md)).
- Remote routes stay `/drafting/*` under the workspace basename. The signed-in URL is still `/t/<slug>/drafting/…`. Changing that prefix is a breaking change ([VERSIONING.md](VERSIONING.md)).
- A new runtime setting is documented in [README.md](README.md) and added to `public/config/runtime.json` and `config/runtime.local.json`. It is not a Docker build arg.
- Theme preference stays on the SDK `storage('drafting')` keys `appTheme` and `themeMode`. Do not call `localStorage` directly.
- nginx keeps `/healthz`, port 8080, and no-cache on `remoteEntry.js`.
- Evidence tier badges remain above draft text on Review and Approval screens.

## Tests

| Layer | Directory | Use it for |
|---|---|---|
| Unit | `test/unit` | Domain rules, use cases, the stream state machine, both AI adapters, the composition root, metrics, standalone bootstrap |
| End to end | `test/e2e` | Render `App` inside `MemoryRouter` (embedded): C9–C11, Ask AI cases, run and section states |

`npm run test:ci` must stay at or above 95% statements, branches, functions, and lines. The check is `.github/scripts/coverage-gate.mjs`, not a Vitest threshold.

## Docs to touch

| You changed | Update |
|---|---|
| `src/`, dependencies, Dockerfile, nginx, `rsbuild.config.ts`, `index.html` | `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) |
| A route or runtime-config field (including the flag `drafting.ai.live`) | [README.md](README.md) and, if the contract moved, [VERSIONING.md](VERSIONING.md) |
| An AI request, frame or vocabulary | [docs/lld](docs/lld/mfe-drafting-lld.md) §6 and §8 |
| A metric | `docs/observability/metrics.md` |
| A pipeline job | [docs/pipeline/README.md](docs/pipeline/README.md) and the matching runbook |

## Branches and commits

`feat/…`, `fix/…`, `docs/…`, `chore/…`. Commit subjects say why.

## Releases

Maintainers tag `vX.Y.Z` after the changelog has `## [X.Y.Z] - YYYY-MM-DD`. Image tags drop the `v`. Details: [VERSIONING.md](VERSIONING.md) and [docs/runbook-release.md](docs/runbook-release.md).
