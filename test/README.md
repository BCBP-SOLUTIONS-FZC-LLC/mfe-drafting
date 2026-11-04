# Tests

Vitest 5, happy-dom, Testing Library. Config: [`vitest.config.ts`](../vitest.config.ts) (does **not** load the federation plugin).

| Directory | What it exercises |
|---|---|
| [`unit/`](unit/) | Standalone bootstrap (`main.tsx`), theme application |
| [`e2e/`](e2e/) | Embedded `App` under `/t/:slug/drafting/*` — overview, C9 draft/review, Ask AI, version conflict, C10 MFA, C11 outline |

## Commands

```bash
npm test
npm run test:coverage
npm run test:ci
```

`test:ci` runs coverage then [`.github/scripts/coverage-gate.mjs`](../.github/scripts/coverage-gate.mjs) at **95%** statements, branches, functions, and lines. Override locally with `COVERAGE_THRESHOLD`.
