# Real-browser suite

The production build (`dist/`) in **Chromium, Firefox and WebKit** under the **image's own response headers**: the checks happy-dom cannot make. Modelled on web-shell's `test/browser`.

```bash
npm run build
npm run test-browser                      # all three engines
npm run test-browser -- --project=webkit  # one engine
npx playwright install chromium firefox webkit   # once, if the browsers are missing
```

## What runs

`global-setup.ts` starts two HTTP servers on `127.0.0.1` (`server.ts`, ephemeral ports):

| Server | Serves |
|---|---|
| App | `dist/` as nginx serves it: headers **read from** `nginx/document-headers.conf` and `nginx/security-headers.conf` (one source), the SPA rule, Cache-Control and CORS/CORP per location from `nginx/default.conf`, `/config/runtime.json`, `/healthz`; recorders for `/otel/*`, `/csp-report` and `/api/*`; `GET /__test/state` and `/__test/reset` |
| Host (second origin) | A page standing in for web-shell: loads the app's `remoteEntry.js` cross-origin with `crossorigin="anonymous"` and the integrity from `dist/remote-manifest-entry.json`, as the SDK's `loadRemote` does |

## Cases (`drafting.spec.ts`)

| Case | Locks |
|---|---|
| Standalone load | No CSP violation, no inline script, no third-party request |
| Routing | `/` goes to `/drafting`; a reload of a deep link keeps the route and requests no missing asset (SPA rule, `assetPrefix: '/'`) |
| Assets | Self-hosted fonts and CSS load from `/assets/` |
| Access | Without the shell there is no grant: Ask AI is disabled (ADR 0008) |
| Fixtures | The AI flag is off by default: no `/api` request |
| Colour contrast | axe `color-contrast` on the overview, served without its CSP for this case only. **Known defect**: the approval link's white on `#8b5cf6` is below 4.5:1; the case is `test.fail()` so it turns red when fixed |
| Container | `remoteEntry.js` loads cross-origin with its integrity and defines `__platform_mfe_drafting` synchronously (an object with `get` and `init`, not a Promise); `./App` resolves; a tampered entry is refused |

Tests run one at a time (`workers: 1`): they share the recorder and reset it in `beforeEach`.
