// Architecture lint: the Frontend Architecture Constitution's layers as a component map and the dependencies
// each component may have, enforced by dependency-cruiser in "allowed" mode: any dependency not declared below
// fails `npm run arch-lint`, including a file that belongs to no component. As in web-shell, test/unit/layer-rules
// keeps a second, import-direction scan, and eslint.config.js adds what a graph cannot see.
//
// presentation -> application -> domain; infrastructure implements the domain contracts and the application's
// ports; app/ is the composition root (docs/architecture/assessment.md). Tests, config/ and scripts are not part
// of the runtime architecture: only src/ is scanned.

/** The platform SDK's subpaths, as resolved in node_modules. */
const sdk = (...subpaths) => `^node_modules/@bcbp-solutions-fzc-llc/frontend-sdk/dist/(${subpaths.join('|')})/`
const ANY_SDK = '^node_modules/@bcbp-solutions-fzc-llc/frontend-sdk/'
const REACT = '^node_modules/(react|react-dom)/'
const ROUTER = '^node_modules/react-router(-dom)?/'
const QUERY = '^node_modules/@tanstack/(react-query|query-core)/'

/** Where each component lives: a directory, or one file. */
const components = {
  // Entities, rules and the repository contract: no framework, no browser, nothing else of ours.
  domain: { in: ['src/domain/'] },
  // Use cases and ports: infrastructure is injected by the composition root.
  application: { in: ['src/application/'] },
  // Adapters: fixtures, the real AI and run adapters, telemetry, storage, standalone config, sign-in redirect.
  infrastructure: { in: ['src/infrastructure/'] },
  // Cross-cutting: constants, hooks (useDismiss, useFocusTrap) and theme ids. Depends on nothing of ours.
  shared: { in: ['src/shared/'] },
  // Presentation: render, capture clicks, call the use cases from useDependencies().
  components: { in: ['src/presentation/components/'] },
  pages: { in: ['src/presentation/pages/'] },
  features: { in: ['src/presentation/features/'] },
  theme: { in: ['src/presentation/theme/'] },
  dependencies: { in: ['src/presentation/dependencies.tsx'] },
  // app/: the composition root and what only it may know.
  layouts: { in: ['src/app/layouts/'] },
  providers: { in: ['src/app/providers/'] },
  routes: { in: ['src/app/routes/'] },
  configuration: { in: ['src/app/configuration/'] },
  styles: { in: ['src/app/styles/'] },
  bootstrap: { in: ['src/app/bootstrap/'] },
  app: { in: ['src/app/App.tsx'] },
}

/**
 * What each component may depend on. A component may always use its own files.
 * - mayDependOn: other components. typeOnlyDependOn: components it may import types from, never values.
 * - vendors: packages it may import (resolved paths); anyVendorDeps: any package.
 * - typeOnlyVendors: packages it may import types from, never values.
 */
const PRESENTATION_SDK = sdk('react', 'i18n', 'problem', 'core', 'auth', 'authz', 'flags', 'nav', 'logging')
const deps = {
  domain: { vendors: [sdk('problem')], typeOnlyVendors: [ANY_SDK] },
  // The SDK's error classes (/problem) and id helper (/core) are values a use case may use.
  application: { mayDependOn: ['domain'], vendors: [sdk('problem', 'core')], typeOnlyVendors: [ANY_SDK] },
  infrastructure: { mayDependOn: ['domain', 'application', 'shared'], anyVendorDeps: true },
  // themes.ts reads daisyUI's theme object.
  shared: { vendors: [REACT, sdk('storage'), '^node_modules/daisyui/'], typeOnlyVendors: [ANY_SDK] },
  theme: { mayDependOn: ['shared', 'dependencies'], vendors: [REACT, sdk('storage')] },
  dependencies: { mayDependOn: ['domain', 'application'], vendors: [REACT], typeOnlyVendors: [ANY_SDK] },
  components: {
    mayDependOn: ['features', 'dependencies', 'domain', 'application', 'shared', 'theme'],
    vendors: [REACT, ROUTER, QUERY, PRESENTATION_SDK],
  },
  features: {
    mayDependOn: ['components', 'dependencies', 'domain', 'application', 'shared'],
    // useWorkspaceRoot reads the workspace basename from the runtime config.
    vendors: [REACT, ROUTER, QUERY, PRESENTATION_SDK, sdk('config')],
  },
  pages: {
    mayDependOn: ['components', 'features', 'dependencies', 'domain', 'application', 'shared', 'theme'],
    vendors: [REACT, ROUTER, QUERY, PRESENTATION_SDK],
  },
  layouts: { mayDependOn: ['components', 'features', 'shared', 'theme', 'dependencies'], vendors: [REACT, ROUTER, sdk('react')] },
  configuration: { mayDependOn: ['shared'], vendors: [sdk('i18n', 'react')] },
  styles: {},
  routes: { mayDependOn: ['layouts', 'pages'], vendors: [REACT, ROUTER, QUERY, sdk('auth', 'config')] },
  providers: { mayDependOn: ['domain', 'application', 'infrastructure', 'dependencies'], anyVendorDeps: true },
  // Composition root: wires everything.
  bootstrap: { mayDependOn: ['app', 'infrastructure', 'configuration', 'styles', 'theme', 'shared', 'dependencies'], anyVendorDeps: true },
  app: { mayDependOn: ['providers', 'routes', 'configuration', 'styles', 'dependencies'], vendors: [REACT, ROUTER, QUERY, sdk('auth', 'config', 'problem')] },
}

// ---- generated rules -------------------------------------------------------------------------

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** A path regex for a component's files. */
const pathOf = (name) =>
  `^(${components[name].in.map((p) => (p.endsWith('/') ? `${escape(p)}` : `${escape(p)}$`)).join('|')})`

for (const name of Object.keys(deps)) if (!components[name]) throw new Error(`arch-lint: deps names unknown component "${name}"`)
for (const name of Object.keys(components)) if (!deps[name]) throw new Error(`arch-lint: component "${name}" has no deps entry`)

const allowed = Object.entries(deps).flatMap(([name, d]) => {
  const from = { path: pathOf(name) }
  return [
    // its own files
    { from, to: { path: pathOf(name) } },
    ...(d.mayDependOn ?? []).map((target) => {
      if (!components[target]) throw new Error(`arch-lint: ${name} may depend on unknown component "${target}"`)
      return { from, to: { path: pathOf(target) } }
    }),
    ...(d.typeOnlyDependOn ?? []).map((target) => {
      if (!components[target]) throw new Error(`arch-lint: ${name} may depend on unknown component "${target}"`)
      return { from, to: { path: pathOf(target), dependencyTypes: ['type-only'] } }
    }),
    ...(d.anyVendorDeps ? [{ from, to: { path: '^node_modules/' } }] : []),
    ...(d.vendors ?? []).map((path) => ({ from, to: { path } })),
    ...(d.typeOnlyVendors ?? []).map((path) => ({ from, to: { path, dependencyTypes: ['type-only'] } })),
  ]
})

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  allowed,
  allowedSeverity: 'error',
  forbidden: [
    { name: 'no-circular', severity: 'error', comment: 'A cycle hides which side owns the dependency.', from: {}, to: { circular: true } },
    { name: 'not-to-unresolvable', severity: 'error', comment: 'An import that resolves to nothing.', from: {}, to: { couldNotResolve: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Type-only imports are dependencies too (and are told apart: `typeOnlyVendors`).
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'default'],
      extensions: ['.ts', '.tsx', '.d.ts', '.js', '.json'],
    },
    // The ambient declaration of import.meta.env is not a component.
    exclude: { path: '^src/env\\.d\\.ts$' },
  },
}
