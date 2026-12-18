# ADR 0004 — Writes use the existing `update:tender` grant

## Status

Superseded by [ADR 0008](0008-use-ai-drafting-access.md). Writes now need `use:ai-drafting`; the `update:tender` fallback was removed on 2026-12-18.

## Context

The shell IAM map grants `update:tender` to tender_admin and tenant_admin. IAM tests assert that map exactly. Standalone mode has no grants, so the drafting screens are view-only there.

## Decision

Drafting write buttons use `useHasPermission('update', 'tender')` and `useReadOnly` through `useDraftingAccess`. This remote does not add a new permission to the shell role map.

## Consequences

A drafting-specific grant needs an IAM change and a shell test update. Until then, tender update access is the write gate.
