# ADR 0005 — Local UI primitives until the design system is published

## Status

Accepted

## Context

The constitution requires buttons, dialogs, tables, and typography from `platform-design-system`. That package is not available to this repository.

## Decision

Drafting keeps the local primitives in `src/presentation/components`. New screens use those primitives. A domain-specific button library is not added.

## Consequences

When `platform-design-system` is published, replace the primitives in one pass. Layout, section rules, and use cases stay.
