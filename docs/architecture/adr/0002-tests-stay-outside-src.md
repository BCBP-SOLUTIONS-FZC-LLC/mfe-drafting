# ADR 0002 — Tests stay in `test/`

## Status

Accepted

## Context

The constitution shows `src/tests`. This repo, CI, and the dashboard keep Vitest tests in `test/` so application source and test setup stay separate. `test/setup.ts` starts the SDK runtime and resets the drafting session.

## Decision

Unit and component journeys stay under `test/`. `src/tests` is not created.

## Consequences

The constitution folder name and this repo differ on purpose. Coverage scripts and CI already point at `test/`.
