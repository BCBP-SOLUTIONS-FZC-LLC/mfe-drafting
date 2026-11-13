# Docs

Operator material for `mfe-drafting`. Product setup stays in the repository [README](../README.md). Version rules stay in [VERSIONING.md](../VERSIONING.md).

| Area | What it is |
|---|---|
| [architecture/](architecture/README.md) | Mermaid sources embedded in [ARCHITECTURE.md](../ARCHITECTURE.md) |
| [pipeline/](pipeline/README.md) | What `ci.yml` and `release.yml` run, and in which order |
| [runbook-coverage-gate.md](runbook-coverage-gate.md) | A red `validate-test` job |
| [runbook-image-scan.md](runbook-image-scan.md) | Hadolint, digest pin, Trivy, or the smoke script |
| [runbook-release.md](runbook-release.md) | A tag that does not publish |
| [observability/metrics.md](observability/metrics.md) | Tier 3 metrics, the inventory, proposed alerts and the runbook |

This remote does not publish a Helm chart or a schema registry. Shared `platform_*` and domain metrics stay in the Platform Observability Registry; this service only adds `portal_drafting_*`.
