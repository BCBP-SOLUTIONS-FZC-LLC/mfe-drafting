# Versioning and releases

This repository is a **deployed micro-frontend remote**, not an npm library other apps install — `package.json` is `"private": true` and its `name` (`mfe-drafting`) is the package identity, not something another app `npm install`s. What gets versioned here is the **container image** (`ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting`) and the **static bundle** attached to the GitHub Release, plus the runtime contract the shell (`app1`) and operators depend on. Versions are published with **Git tags** and described in [CHANGELOG.md](./CHANGELOG.md).

This document follows the same SemVer / image-tag / maintainer-process layout as `mfe-dashboard`, `mfe-tender`, and `iam-org-membership`. There is no Helm chart in this repo.

## Semantic versioning (SemVer)

We use [SemVer 2.0.0](https://semver.org/): `MAJOR.MINOR.PATCH` (e.g. `v1.2.3`).

| Bump | When you change | Examples |
|------|-----------------|----------|
| **MAJOR** | Breaking change in the runtime contract (§ below) | Renaming the federation container (`drafting`) or `remoteEntry.js`, removing `./App` or changing its props so the shell cannot mount it, dropping a shared singleton so the shell cannot load it, removing `/healthz` or `/`, removing `auth.signInUrl` from the runtime config contract, changing the image listen port, removing `/t/:slug/drafting` route prefix without a migration |
| **MINOR** | New backward-compatible capability | A new optional prop on `./App`, a new drafting route that does not remove an existing one, a new optional field in `/config/runtime.json` |
| **PATCH** | Backward-compatible fix | Screen, theme, or navigation bug fix, visual fix that does not change the federation contract, dependency bump with no observable behavior change, documentation-only correction |

### What counts as the runtime contract

| In scope (SemVer applies) | Out of scope (may change without MAJOR) |
|---------------------------|------------------------------------------|
| Federation container `name` (`drafting`), `filename` (`remoteEntry.js`), and the `./App` expose in `rsbuild.config.ts` | Internal file layout under `src/`, component names that are not the exposed `./App`, CSS class names |
| `./App` takes no props. The shell owns the user, sign-out and theme | Mock section, approval, and generation rows. They are fixture data, not an API |
| Shared singletons and their `requiredVersion`: `react` `^19.3.0`, `react-dom` `^19.3.0`, `react-router-dom` `^7.18.4` | Patch-level upgrades inside those ranges |
| Routes `/drafting`, `/drafting/sections/:sectionId`, `/drafting/approve/:deliverableId`, and `/drafting/generate/:jobId`, under the workspace basename `/t/<slug>` when the URL has one. Opened alone, unknown paths redirect to `/drafting` | Copy, badge labels, and theme class names |
| `auth.signInUrl` in `/config/runtime.json`: where logout sends the browser on the standalone page. Also `flags["drafting.ai.live"]`, which turns the real AI adapter on (default off) | The file mounted in a given environment. A production image must mount its own `runtime.json` |
| Image listen port **8080**, `GET /healthz` (plain `ok`), `GET /` (document with `id="app"`), `GET /remoteEntry.js` (no-cache), hashed files under `/assets/` | nginx config comments, cache headers on files other than the ones named here |
| `package.json` `version` once a tag exists — it must match the Git tag without the `v` | The npm package name. It is not published |

Nothing environment-specific is compiled into the bundle. Do not put secrets in `runtime.json`; it is a public file.

### Guarantees

- **Pre-`v1.0.0` (current status):** per [SemVer §4](https://semver.org/#spec-item-4), anything may change at any time while the major version is `0`.
- **MAJOR (once `v1` ships):** breaking changes to the runtime contract ship as `v2.0.0` with migration notes in the CHANGELOG.
- **MINOR:** safe to roll the image forward without changing the shell's import of `drafting/App` or the shared React versions, unless you opt into a new capability.
- **PATCH:** drop-in image replacement.

## Supported releases

| Version | Status | Image tag | Notes |
|---------|--------|-----------|-------|
| *(none tagged)* | **Unreleased** | — | [CHANGELOG.md](CHANGELOG.md) lives entirely under `[Unreleased]`. `package.json` `version` is `0.0.0` |
| `< v0.1.0` | — | — | No tagged Git releases |

## Consume a release

Do not add this repository as an npm dependency. The shell loads `remoteEntry.js` from the `drafting` entry in its remote manifest. You can also unpack the static tarball from the GitHub Release behind any static host that preserves the paths above.

### Pull and verify the image

Once a tag exists:

```bash
docker pull ghcr.io/bcbp-solutions-fzc-llc/mfe-drafting:0.1.0
```

Cosign verify identities (when release workflows are wired) follow the same pattern as `mfe-dashboard`, with repository `mfe-drafting` and `@refs/heads/(main|master)$` or `@refs/tags/.*$`.

### Image tag table

`docker/metadata-action` uses `type=semver,pattern={{version}}`, which **strips** the leading `v` from the Git tag.

| Git tag | Image tags |
|---------|------------|
| `v1.2.3` | `1.2.3`, `1.2`, `1`, `latest` |
| `v1.2.3-rc.1` | `1.2.3-rc.1` only (`latest` is omitted when the tag contains `-`) |
| push to `main` / `master` | branch name and `sha-<short>` (not a release) |

## Cut a release

1. `npm run test:ci` and `npm run build` pass locally.
2. Add `## [X.Y.Z] - YYYY-MM-DD` to [CHANGELOG.md](CHANGELOG.md) and move the `[Unreleased]` notes into it.
3. Set `package.json` `version` to `X.Y.Z` (no `v`).
4. Tag the commit: `git tag -a vX.Y.Z -m "vX.Y.Z"` and push the tag.
5. Mount the environment's `/config/runtime.json` (including `auth.signInUrl`) when the image is deployed. The build does not bake that URL in.

The workflow publishes the image, a CycloneDX SBOM, provenance, and `mfe-drafting_vX.Y.Z_dist.tar.gz` plus checksums when CI is present. It does not deploy a cluster.

## Related

- [README.md](README.md) — run it locally and read the contract
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the remote is put together
- [docs/pipeline/README.md](docs/pipeline/README.md) — job order
- [docs/runbook-release.md](docs/runbook-release.md) — a tag that did not publish
