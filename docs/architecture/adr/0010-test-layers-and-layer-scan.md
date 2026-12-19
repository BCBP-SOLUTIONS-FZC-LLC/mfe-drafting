# ADR 0010 — Test layers like web-shell, `arch-lint` and an import scan

## Status

Accepted

## Context

The constitution asks for contract tests, Playwright for critical journeys and accessibility, and enforced dependency rules. This repo had unit and e2e tests only, and held the layer rule "by review" because there is no `arch-lint` (dependency-cruiser) yet.

## Decision

- `.dependency-cruiser.cjs` and `npm run arch-lint` (as in web-shell): every dependency in `src/` must be declared in a component map. `test/unit/arch-lint.test.ts` proves each rule fires on a copy of `src/` with probes. `test/unit/layer-rules.test.ts` scans import direction as a second, cheaper check.
- `tsconfig.test.json` and `npm run typecheck` check the tests too (`tsc` alone checks only `src/`); the first run found 21 type errors in tests, now fixed.
- `test/unit/hardcoded-text.test.ts` finds literal user-facing text in `src/presentation` and `src/app`.
- `.github/scripts/bundle-budget.mjs` (`npm run budget`) fails a build that outgrows its gzip budget: the remote entry and chunks, and the standalone page.
- `test/unit/no-sdk-duplicates.test.ts` and `i18n-catalog.test.ts` hold "never reimplement the SDK" and "no duplicate message keys".
- `test/integration` runs axe on every screen, `test/contract` locks what web-shell relies on, `test/smoke` checks the nginx image, and `test/browser` runs Playwright (Chromium, Firefox, WebKit) on the production build.
- The browser suite reads its headers from `nginx/*.conf`, so the image's CSP is the one source.

## Consequences

CI runs smoke (inside the `smoke` job, against the built image) and browser (a `browser` job in Playwright's image, as mfe-tender) but has not run yet (billing). `npm run test-browser` and `npm run test-smoke` are not part of `npm test`. The workflows and the image use Node 26 (LTS), as mfe-tender; the builder was `node:25`, which is not an LTS release. A known contrast defect is recorded as `test.fail()` in the browser suite and must be removed when fixed.
