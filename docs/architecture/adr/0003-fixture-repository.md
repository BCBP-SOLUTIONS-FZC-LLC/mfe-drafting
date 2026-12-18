# ADR 0003 — Fixture repository until a drafting API exists

## Status

Accepted

## Context

There is no drafting HTTP API in this repository. The previous module store held a session copy of the fixtures and reset on reload. Pages need that same behaviour: distinct sections, unknown ids, version conflict on save, and edits that survive navigation inside one page load.

## Decision

`FixtureDraftingRepository` implements `DraftingRepository` and is the session. `draftingSession()` is one instance per page load. `createDependencies()` binds use cases to that instance. An HTTP repository, when it exists, is swapped in the composition root only.

## Consequences

A reload starts from `src/infrastructure/fixtures/snapshot.ts` again. Domain rules (`versionConflict`, `alignToLatest`, comment feed) stay independent of the fixture class.

The AI streams follow the same pattern: a fixture `GenerationStream` is the default and the real adapter is swapped in the composition root by a runtime flag ([ADR 0007](0007-ai-streams-behind-a-port.md)). `tenderId`, `tenderSectionRef` and `sectionType` on a section are fixture values until Tender's Section reads exist.
