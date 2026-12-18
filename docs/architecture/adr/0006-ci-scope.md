# ADR 0006 — CI runs lint, typecheck, and Vitest

## Status

Accepted

## Context

The constitution asks for domain coverage above 90 percent, contract tests, and Playwright on critical journeys. This repository's workflow is lint, `tsc --noEmit`, and `npm run test:ci`. The suite clears the 95 percent gate on statements, branches, functions, and lines. No drafting API schema is published here, and Playwright is not installed.

## Decision

CI runs lint, typecheck, and `npm run test:ci` (Vitest coverage plus the 95 percent gate). Domain rules have a unit test. Screen journeys stay in `test/e2e` on React Testing Library. Playwright joins CI when a shell and a drafting API are available in the pipeline.

## Consequences

A green CI run enforces the 95 percent coverage gate. It does not by itself prove a browser journey outside Vitest.
