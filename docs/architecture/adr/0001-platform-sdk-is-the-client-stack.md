# ADR 0001 — Platform SDK is the approved client stack

## Status

Accepted

## Context

The constitution names TanStack Query for server state, Zustand for client state, i18next for copy, a shell-owned auth context, and OpenTelemetry at bootstrap. The platform already ships those jobs inside `@bcbp-solutions-fzc-llc/frontend-sdk` 1.0.0-alpha.12: `useApi`, SDK storage, `registerNamespace` / `useT`, shell auth (`useCurrentUser`, `useSignOut`, `useStepUp`, `useHasPermission`), and `getServiceMeter` / `getLogger`. `mfe-dashboard` uses that SDK as the constitution implementation.

## Decision

Drafting uses the SDK for those concerns. It does not add TanStack Query, Zustand, i18next, Keycloak, MSAL, or a second OpenTelemetry SDK.

## Consequences

A reader of the constitution maps `useApi` to the server-state requirement, the session repository plus SDK storage to client state, `useT` to localization, shell auth hooks to `useAuth`, and `TelemetryProvider` in the SDK bootstrap to the observability wrapper. Replacing the SDK later is a platform change, not a drafting change.
