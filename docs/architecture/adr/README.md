# Architecture decision records

Decisions for this remote. Each file is one decision: context, decision, consequences. A new ADR takes the next number; a decision that changes an old one amends it or supersedes it, and says so in both.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-platform-sdk-is-the-client-stack.md) | The platform SDK is the client stack; server state is TanStack Query (amended 2026-12-19) | Accepted |
| [0002](0002-tests-stay-outside-src.md) | Tests stay in `test/` | Accepted |
| [0003](0003-fixture-repository.md) | Fixture repository until a drafting API exists | Accepted |
| [0004](0004-update-tender-grant.md) | Writes use the existing `update:tender` grant | Superseded by 0008 |
| [0005](0005-local-ui-primitives.md) | Local UI primitives until the design system is published | Accepted |
| [0006](0006-ci-scope.md) | CI runs lint, typecheck and Vitest | Accepted |
| [0007](0007-ai-streams-behind-a-port.md) | AI streams behind a port, fixture by default, real adapter by flag | Accepted |
| [0008](0008-use-ai-drafting-access.md) | Writes need `use:ai-drafting` | Accepted |
| [0009](0009-entities-follow-the-rg-contract.md) | Entities follow the Retrieval & Generation contract | Accepted |
| [0010](0010-test-layers-and-layer-scan.md) | Test layers like web-shell; `arch-lint`, typecheck of tests, text scan and bundle budget | Accepted |

The constitution assessment that these answer is [../assessment.md](../assessment.md).
