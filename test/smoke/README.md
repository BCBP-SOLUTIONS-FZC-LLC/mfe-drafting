# Smoke tests

The served image as a browser or the shell meets it:

- the standalone document (no inline script, CSP, never framed, `noindex`);
- the SPA rule: only extension-less paths get `index.html`;
- `/remoteEntry.js`: JavaScript, `no-cache`, CORS and CORP for the shell's cross-origin load, defines `__platform_mfe_drafting`;
- hashed assets: immutable, CORS; missing assets, API, config and remote paths are 404;
- `/config/runtime.json` and `/healthz`.

GET only. Not part of `npm test`; run it with `npm run test-smoke` (`vitest.smoke.config.ts`).

```sh
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN -t mfe-drafting:local .
docker run -d --rm -p 127.0.0.1:18080:8080 mfe-drafting:local
SMOKE_BASE_URL=http://127.0.0.1:18080 npm run test-smoke
```

A non-localhost URL selects `SMOKE_MODE=live` (a deployment); set `SMOKE_MODE=image` to override. The expectations come from `nginx/default.conf`.
