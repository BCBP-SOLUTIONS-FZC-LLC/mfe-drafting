# Changelog

All notable changes to this remote are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html) as described in [VERSIONING.md](VERSIONING.md).

Nothing is tagged yet. `package.json` `version` is `0.0.0`. Everything that is true of the tree today is listed under `[Unreleased]`. The first Git tag will move those notes into a dated `## [X.Y.Z]` section. Pull requests that change `src/`, dependencies, the Dockerfile, or nginx config should add a line under `[Unreleased]`.

## [Unreleased]

### Added

- Module Federation remote `app4` exposing `./App` (`remoteEntry.js`) with shared singletons `react` `^19.3.0`, `react-dom` `^19.3.0`, and `react-router-dom` `^7.18.4`.
- Drafting screens C9–C11 under `/t/:slug/drafting/*`, with mock fixtures in `src/mocks/drafting.ts`:
  - C9 section workspace (draft/review), unsupported claims, gap markers, stale version conflict
  - C9a Ask AI drawer (draft/improve/question/extract, streaming, verified insert, quota exhausted)
  - C10 approve & sign (evidence score, PDF preview mock, MFA, approval invalidation)
  - C11 automated generation (outline approval, progress, section cards, suspended quota)
- Host contract: optional `userLabel` and `onLogout`. Without `onLogout`, logout navigates to `VITE_APP1_URL` (default `http://localhost:5001`).
- Standalone routing on port **5004**: `/` and unknown paths redirect to `/t/demo/drafting`. Inside the shell's router the same pages are relative under `/t/:slug/drafting/*`.
- Theme stored in `localStorage` under `bcbp.appTheme` and `bcbp.themeMode` (Aura light/dark plus daisyUI themes).
- Unprivileged nginx image on port **8080** (`GET /healthz` returns `ok`, `remoteEntry.js` and `mf-manifest.json` are not cached, `/assets/` is immutable). Build arg `VITE_APP1_URL`.
- Tests under `test/unit` and `test/e2e`. `npm run test:ci` is the local gate (`.github/scripts/coverage-gate.mjs`).
- Pre-commit hook (`.githooks/pre-commit`, installed with `npm run hooks:install`).
- Operator docs: this changelog, [README.md](README.md), [VERSIONING.md](VERSIONING.md), [CONTRIBUTING.md](CONTRIBUTING.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [docs/](docs/README.md).

### Known gaps

- Drafting data is mocked in the browser. There is no backend and no auth in this repo. The shell owns sign-in.
- Full GitHub Actions workflows may still need to be copied from `mfe-dashboard` and retargeted to `mfe-drafting` / `app4` before CI publishes images.
- Host loads this remote via web-shell `VITE_APP4_URL` / `app4` on `/t/:slug/drafting/*` (sidebar Drafting after Tenders).
- Statement/branch coverage may sit below the 95% gate on some screens; `npm test` passes while `npm run test:ci` may fail until more branches are exercised.
- Pre-v1: the contract in [VERSIONING.md](VERSIONING.md) is descriptive until the first tag.

### Current architecture notes

- Image (planned): `ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting`, `linux/amd64`, listen 8080, `USER 101`.
- Bases (digest-pinned): `node:22-bookworm` and `nginxinc/nginx-unprivileged:1.27-alpine`.
- The shell loads this remote. This remote does not load other remotes.
