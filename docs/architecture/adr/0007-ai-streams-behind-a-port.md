# ADR 0007 — AI streams behind a port, fixture by default, real adapter by flag

## Status

Accepted

## Context

Ask AI reads three POST responses that stream `text/event-stream`: R-2 answers, R-3 section drafts and A-6 regenerate (LLM Product and Screen Specification §2.2, §5). Retrieval & Generation is not deployed yet, and Tender's Section reads, which supply `tender_id`, `tender_section_ref` and `section_type`, are not built. The SDK's `ApiClient.stream()` (alpha.12) reads these streams with the token, request id, 401 refresh, problem parsing and metrics. A hand-written `fetch` reader would need the access token, which the SDK never gives a remote, and `openEventStream` is GET-only and reconnects by itself, which would start a second generation.

## Decision

- Presentation and the use cases depend on two ports: `GenerationStream` (answer, draft, regenerate, resolve a fact conflict) and `ArtefactContent` (A-9). Requests are camelCase; the adapter maps them to snake_case and the frames back.
- `GenerationSession` (`src/application/use-cases/generation.ts`) is the state machine. It is framework-free and owns the idempotency key, replay with backoff, Stop and the A-9 read after a replay.
- Two adapters. The **fixture** adapter yields exactly R&G's frames, with delays, for every scripted case. The **http** adapter uses `ApiClient.stream()` only.
- The composition root picks the adapter **per call** from the runtime flag `drafting.ai.live` (`getFlag`, default `false`). Standalone, `?aiCase=<scenario>` picks the fixture case, enabled only by `main.tsx`.
- The remote never reads the token, never writes its own reader, and never uses `openEventStream` for these routes.

## Consequences

- The UI is built and tested against the real contract before R&G exists, and production cannot show scripted results unless an environment turns the flag on by mistake.
- Turning the flag on needs R&G deployed with a Model Gateway **and** real Tender Section ids. Until then the ids are fixtures.
- The whole remote can still be switched off by the shell's kill switch `remote.drafting.disabled`. That is the shell's, not this repo's.
- A-9, A-7 and the `fact-conflict-resolution` path are assumptions until R&G's contract is confirmed ([LLD §15](../../lld/mfe-drafting-lld.md#15-open-items)).
