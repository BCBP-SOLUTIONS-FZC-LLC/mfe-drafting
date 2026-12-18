# ADR 0009 — Entities follow the Retrieval & Generation contract

## Status

Accepted

## Context

The first fixtures used letter grades (A/B/C/Weak/Ungraded) for evidence, a source "confidence", four run statuses, three section states and an outline of plain strings. R&G has none of those: it grades **claims and outputs**, not sources, with one four-value tier, and returns eight run statuses, five section states and an outline of `{ref, type}` with a version and a gate expiry (LLM spec §2.3, §2.5; C-4, C-5, C-9).

## Decision

- `EvidenceTier` is `SUPPORTED | PARTIAL | INSUFFICIENT | NOT_COMPUTED`. Not graded is grey and never green. Completeness is shown separately.
- A source shows its `rank`, not a grade.
- `RunStatus` has eight values (`pending`, `outline_building`, `awaiting_outline_approval`, `generating`, `suspended`, `complete`, `failed`, `cancelled`), with `RunFailureReason` (nine values) and `RunStage` (five).
- `SectionState` has five values (`pending`, `generating`, `complete`, `gap`, `failed`) plus `flaggedForReview`. Only a complete section has a tier.
- `Outline` is `{ state, version, sections: {ref, type}[], gateExpiresAt? }`.
- The three vocabularies (evidence tier, run status, section state) are never shown on the same chip. The values are exported constants so tests can pin their size.

## Consequences

- The fixtures, locale catalog and screens carry the same words as R&G, so an HTTP repository later maps names, not meanings.
- Domain Profile labels for section types come from Tender later; until then a type is shown as plain words.
- Approving an outline does not yet send the outline version (no API behind it).
