# ADR 0001 — Platform SDK is the approved client stack

## Status

Accepted. Amended 2026-12-19: server state now uses TanStack Query (see Amendment); the rest stands.

## Context

The constitution names TanStack Query for server state, Zustand for client state, i18next for copy, a shell-owned auth context, and OpenTelemetry at bootstrap. The platform already ships those jobs inside `@bcbp-solutions-fzc-llc/frontend-sdk` 1.0.0-alpha.12: `useApi`, SDK storage, `registerNamespace` / `useT`, shell auth (`useCurrentUser`, `useSignOut`, `useStepUp`, `useHasPermission`), and `getServiceMeter` / `getLogger`. `mfe-dashboard` uses that SDK as the constitution implementation.

## Decision

Drafting uses the SDK for those concerns. It does not add Zustand, i18next, Keycloak, MSAL, or a second OpenTelemetry SDK.

## Consequences

A reader of the constitution maps the session repository plus SDK storage to client state, `useT` to localization, shell auth hooks to `useAuth`, and `TelemetryProvider` in the SDK bootstrap to the observability wrapper. Replacing the SDK later is a platform change, not a drafting change.

## Amendment (2026-12-19): server state is TanStack Query

web-shell's ADR 0002 exempts only the shell (two start-up calls) and says domain microfrontends follow the constitution; `mfe-tender` and `mfe-dashboard` already use `@tanstack/react-query`. Drafting has lists, details and a search, so it follows.

- `src/app/App.tsx` provides one `QueryClient` per mount (`createQueryClient`: no retries, because the SDK `ApiClient` retries; no refetch on window focus, because `useRefetchOnFocus` does it).
- `useAsync(name, load, key)` and `useLoadable(screen, load, deps, telemetry)` are the only readers; pages and use cases keep their shape. `name` is the query's identity: call sites that read the same thing share a fetch and its cache.
- Not queries: the AI streams (`GenerationSession`, ADR 0007), which are not request/response, and the session repository (a synchronous fixture store).
- Zustand stays out: client state is component state and the session repository; nothing is shared between screens that would need a store.
