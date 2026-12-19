# Docs

Operator material for `mfe-drafting`. Product setup stays in the repository [README](../README.md). Version rules stay in [VERSIONING.md](../VERSIONING.md).

| Area | What it is |
|---|---|
| [HANDOFF.md](HANDOFF.md) | The state of the repository, decisions, local stack, open items and next steps, for whoever picks this up |
| [lld/mfe-drafting-lld.md](lld/mfe-drafting-lld.md) | Low-level design: the runtime contract, domain model, the AI stream, flows, failure handling, open items |
| [architecture/](architecture/README.md) | Mermaid sources embedded in [ARCHITECTURE.md](../ARCHITECTURE.md), the assessment and the ADRs (0001–0010) |
| [pipeline/](pipeline/README.md) | What `ci.yml`, `release.yml` and the `validate-*` workflows run, and in which order |
| [runbook-coverage-gate.md](runbook-coverage-gate.md) | A red `validate-test` job |
| [runbook-image-scan.md](runbook-image-scan.md) | Hadolint, digest pin, Trivy, or the smoke script |
| [runbook-release.md](runbook-release.md) | A tag that does not publish |
| [observability/metrics.md](observability/metrics.md) | Tier 3 metrics, the inventory, proposed alerts and the runbook |
| [observability/logs-and-traces.md](observability/logs-and-traces.md) | Logs and spans, all through the platform SDK, and the rules for adding one |

This remote does not publish a Helm chart or a schema registry. Shared `platform_*` and domain metrics stay in the Platform Observability Registry; this service only adds `portal_drafting_*`.
