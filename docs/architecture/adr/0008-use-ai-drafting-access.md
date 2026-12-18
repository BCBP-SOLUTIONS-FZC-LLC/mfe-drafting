# ADR 0008 — Writes need `use:ai-drafting`

## Status

Accepted. Supersedes [ADR 0004](0004-update-tender-grant.md). The temporary `update:tender` fallback was removed on 2026-12-18, after web-shell `v0.7.1` granted `use:ai-drafting` to every role.

## Context

ADR 0004 gated writes on `update:tender`, which the shell grants to tender_admin and tenant_admin only. LLM spec §4.3 and C-7 call that wrong for drafting: a preparator is a plain `member` with a department level, and R&G grants `generate` to every tenant role on its departments' tenders. The spec names a new permission, `use:ai-drafting`, for every role from member up, disabled in a read-only workspace. web-shell `0.7.0` does not grant `use:ai-drafting` yet.

## Decision

`useDraftingAccess` returns `canWrite = use:ai-drafting && !useReadOnly()`. Until web-shell `v0.7.1` it also accepted `update:tender`, because the shell granted nothing else. This remote adds no permission to the shell's role map.

## Consequences

- A plain member can draft. `update:tender` alone no longer grants writing.
- The grant comes from the shell's role map at run time. Deploy this remote only with web-shell `v0.7.1` or later: on `v0.7.0` or earlier nobody holds `use:ai-drafting`, so nobody can draft.
- These are UI hints. R&G and Tender authorise the request.
