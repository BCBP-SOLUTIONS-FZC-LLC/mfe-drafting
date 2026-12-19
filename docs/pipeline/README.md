# Pipeline

How GitHub Actions builds, tests, and publishes `mfe-drafting`. Workflows live in [`.github/workflows/`](../../.github/workflows). Scripts they call live in [`.github/scripts/`](../../.github/scripts).

Six workflow files, the same layout as `mfe-operator` (a `browser` job runs `npm run test-browser` in Playwright's image, and `smoke` runs `npm run test-smoke` against the built image). `validate-quality` also runs `npm run arch-lint` and `npm run typecheck`, and `validate-test` the bundle budget. Markdown-only pushes and pull requests skip `ci.yml` (`paths-ignore: '**.md'`). A commit that also touches code still runs.

| Workflow | When | What it decides |
|---|---|---|
| [`ci.yml`](../../.github/workflows/ci.yml) | Pull request or push to `main` or `master`, or a manual run | Tests, image, scan, smoke. Push to `main` also publishes and signs |
| [`validate-test.yml`](../../.github/workflows/validate-test.yml) | Called by `ci.yml` and `release.yml` | Vitest, the 95% coverage gate, then `npm run build` |
| [`validate-dependencies.yml`](../../.github/workflows/validate-dependencies.yml) | Called by `ci.yml` and `release.yml` | OWASP Dependency-Check on `package-lock.json`, CVSS ≥ 7 fails. Needs the secret `NVD_API_KEY`. Suppressions only in `config/dependency-check-suppressions.xml` |
| [`validate-quality.yml`](../../.github/workflows/validate-quality.yml) | Called by `ci.yml` and `release.yml` | `npm run lint`, workflow hygiene, digest-pinned `FROM` lines, production `npm audit` |
| [`changelog-check.yml`](../../.github/workflows/changelog-check.yml) | Pull request touching `src/`, the lockfile, the Dockerfile, nginx, `rsbuild.config.ts`, or `index.html` | `CHANGELOG.md` is in the diff |
| [`release.yml`](../../.github/workflows/release.yml) | Tag `vX.Y.Z` or `vX.Y.Z-*`, or a manual run with a tag input | Changelog section, image, SBOM, provenance, GitHub Release |

Dependabot opens pull requests for npm, Docker, and GitHub Actions (`.github/dependabot.yml`) when present.

Node on every job is **22**. `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` is set so JavaScript actions run on the runner's current Node.

## Pull request and main

```mermaid
flowchart LR
    test["validate-test\nVitest and 95% gate\nnpm run build"]
    quality["validate-quality\npin, LF, npm audit"]
    build["build-image\nHadolint then Buildx cache"]
    trivy["trivy\nCRITICAL HIGH UNKNOWN"]
    smoke["smoke\nsize, /healthz, /, remoteEntry.js"]
    summary["pr-summary\npull requests only"]
    push["push\nmain and master only\nGHCR and Cosign"]

    test --> trivy
    build --> trivy
    test --> smoke
    build --> smoke
    test --> summary
    quality --> summary
    build --> summary
    trivy --> summary
    smoke --> summary
    test --> push
    quality --> push
    trivy --> push
    smoke --> push
```

Source: [`mermaid/ci-flow.mmd`](mermaid/ci-flow.mmd).

`build-image` does not wait for the test job. Trivy and smoke wait for both the test job and the image. A test failure still skips the scan and the smoke run. `validate-quality` does not block those two. It does block `push`. The summary comment is skipped when any upstream job fails (`if` on the job).

| Job | Gate |
|---|---|
| `validate-test` | `npm ci`, `npm run test:coverage`, [`.github/scripts/coverage-gate.mjs`](../../.github/scripts/coverage-gate.mjs) at 95% for statements, branches, functions, and lines, upload `coverage/`, then `npm run build` (`tsc` and Rsbuild). See [the coverage runbook](../runbook-coverage-gate.md) |
| `validate-quality` | `npm run lint`. No HTML entities in workflows or scripts. LF in `.github/scripts`, `.github/workflows`, `Dockerfile`, and `nginx/`. Every `FROM` is `image:tag@sha256:…`. `.dockerignore` exists. `npm audit --omit=dev --audit-level=high` |
| `build-image` | Hadolint on `Dockerfile`, then a `linux/amd64` build tagged `mfe-drafting-ci-test` and stored in the Actions cache. No environment URL is a build arg; logout comes from the mounted `runtime.json` |
| `validate-dependencies` | Java 21, the cached NVD data, `.github/scripts/dependency-check.sh`; the report is uploaded as an artifact |
| `trivy` | Reloads that cached image. Fails on unfixed **CRITICAL**, **HIGH**, or **UNKNOWN**. See [the image runbook](../runbook-image-scan.md) |
| `smoke` | Same cached image. Image size, `GET /healthz` contains `ok`, `GET /` is 200 and contains `id="app"`, `GET /remoteEntry.js` is 200 |
| `pr-summary` | Posts one PR comment when the summary job is wired |
| `push` | Push events on `main` or `master` only. Publishes `ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting` with Cosign keyless sign |

Concurrency group `ci-<workflow>-<ref>` cancels an older run on the same ref.

## Release

```mermaid
flowchart LR
    test["validate-test"]
    quality["validate-quality"]
    build["build\ntag matches HEAD\nchangelog section\ndist tarball"]
    docker["docker\nsemver tags, Trivy,\nSBOM, provenance, Cosign"]
    publish["publish\nGitHub Release"]

    test --> build
    quality --> build
    build --> docker
    build --> publish
    docker --> publish
```

Source: [`mermaid/release-flow.mmd`](mermaid/release-flow.mmd).

The GitHub Release asset is `mfe-drafting_<tag>_dist.tar.gz` plus checksums. Publish waits for the image job. There is no deploy job.

## Local equivalents

| CI step | Local command |
|---|---|
| Coverage gate | `npm run test:ci` |
| Production build | `npm run build` |
| Pre-commit checks | `npm run hooks:install`, then commit |
| Image | `docker build -t mfe-drafting:dev .` |

The hook does not replace `npm run test:ci`.
