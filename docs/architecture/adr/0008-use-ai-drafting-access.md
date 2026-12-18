# ADR 0008 — Writes need `use:ai-drafting`, with `update:tender` as a temporary fallback

## Status

Accepted. Supersedes [ADR 0004](0004-update-tender-grant.md).

## Context

ADR 0004 gated writes on `update:tender`, which the shell grants to tender_admin and tenant_admin only. LLM spec §4.3 and C-7 call that wrong for drafting: a preparator is a plain `member` with a department level, and R&G grants `generate` to every tenant role on its departments' tenders. The spec names a new permission, `use:ai-drafting`, for every role from member up, disabled in a read-only workspace. web-shell `0.7.0` does not grant `use:ai-drafting` yet.

## Decision

`useDraftingAccess` returns `canWrite = (use:ai-drafting || update:tender) && !useReadOnly()`. The `update:tender` term is transitional: without it, nobody could write until the shell ships the grant. This remote still adds no permission to the shell's role map.

## Consequences

- Tender admins keep working today. Plain members get access the moment the shell grants `use:ai-drafting`, with no change here.
- When the shell ships the grant, delete the `update:tender` term and its test ("keeps tender admins working until the shell grants use:ai-drafting"), then supersede this ADR's fallback note.
- These are UI hints. R&G and Tender authorise the request.
