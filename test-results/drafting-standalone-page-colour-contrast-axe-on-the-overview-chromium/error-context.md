# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: drafting.spec.ts >> standalone page >> colour contrast (axe) on the overview
- Location: test/browser/drafting.spec.ts:84:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 6

- Array []
+ Array [
+   Array [
+     ".mt-3:nth-child(5) > a > .border-0.bg-\\[\\#8b5cf6\\].text-white",
+     "a[href$=\"apr-tech-1\"] > .border-0.bg-\\[\\#8b5cf6\\].text-white",
+   ],
+ ]
```

# Page snapshot

```yaml
- main [ref=f1e4]:
  - generic [ref=f1e5]:
    - generic [ref=f1e6]:
      - generic [ref=f1e7]:
        - heading "Drafting Overview" [level=1] [ref=f1e8]:
          - generic [ref=f1e9]: Drafting
          - generic [aria-hidden] [ref=f1e10]: ">"
          - generic [ref=f1e11]: Overview
        - paragraph [ref=f1e12]: Section workspaces, automated generation and deliverable approval. C9–C11.
      - link [ref=f1e14] [cursor=pointer]:
        - /url: /drafting/ask
        - button "Ask and search" [ref=f1e15]
    - generic [ref=f1e16]:
      - generic [ref=f1e17]:
        - heading "Section workspaces (C9)" [level=2] [ref=f1e19]
        - searchbox "Search sections…" [ref=f1e20]
        - list [ref=f1e21]:
          - listitem [ref=f1e22]:
            - link "Methodology Technical Proposal · draft" [ref=f1e23] [cursor=pointer]:
              - /url: /drafting/tenders/tender-1/sections/methodology?mode=draft
              - text: Methodology
              - generic [ref=f1e24]: Technical Proposal · draft
          - listitem [ref=f1e25]:
            - link "Executive Summary Technical Proposal · review" [ref=f1e26] [cursor=pointer]:
              - /url: /drafting/tenders/tender-1/sections/executive_summary?mode=review
              - text: Executive Summary
              - generic [ref=f1e27]: Technical Proposal · review
          - listitem [ref=f1e28]:
            - link "Risk Matrix Technical Proposal · draft" [ref=f1e29] [cursor=pointer]:
              - /url: /drafting/tenders/tender-1/sections/risk_matrix?mode=draft
              - text: Risk Matrix
              - generic [ref=f1e30]: Technical Proposal · draft
      - generic [ref=f1e31]:
        - generic [ref=f1e32]:
          - heading "Automated generation (C11)" [level=2] [ref=f1e33]
          - generic [ref=f1e34]: Outline ready for review
        - paragraph [ref=f1e35]: Technical Proposal Generation
        - paragraph [ref=f1e36]: 72%
        - paragraph [ref=f1e37]: Foundation sections
        - link [ref=f1e39] [cursor=pointer]:
          - /url: /drafting/tenders/tender-1/generations/gen-tech-1
          - button "Open dashboard" [ref=f1e40]
        - list [ref=f1e41]:
          - listitem [ref=f1e42]:
            - link "Commercial Schedule Generation" [ref=f1e43] [cursor=pointer]:
              - /url: /drafting/tenders/tender-1/generations/gen-quota
          - listitem [ref=f1e44]:
            - link "Pricing Schedule Generation" [ref=f1e45] [cursor=pointer]:
              - /url: /drafting/tenders/tender-1/generations/gen-finished
      - generic [ref=f1e46]:
        - generic [ref=f1e47]:
          - heading "Approve & sign (C10)" [level=2] [ref=f1e48]
          - generic [ref=f1e49]: Supported
        - paragraph [ref=f1e50]: Technical Proposal
        - paragraph [ref=f1e51]: 84 supported claims · 3 comments
        - link [ref=f1e53] [cursor=pointer]:
          - /url: /drafting/approve/apr-tech-1
          - button "Open approval" [ref=f1e54]
```

# Test source

```ts
  1   | // The production build in a real browser under the image's own headers and CSP: the checks happy-dom cannot make.
  2   | import { expect, test, type Page } from '@playwright/test'
  3   | 
  4   | const app = () => process.env.BROWSER_APP_URL!
  5   | const host = () => process.env.BROWSER_HOST_URL!
  6   | 
  7   | interface State {
  8   |   csp: unknown[]
  9   |   otel: unknown[]
  10  |   api: { method: string; path: string }[]
  11  |   served: { path: string; status: number }[]
  12  | }
  13  | const state = async (page: Page): Promise<State> => (await page.request.get(`${app()}/__test/state`)).json()
  14  | 
  15  | /** Browser-side CSP violations, which Playwright sees as console errors and the securitypolicyviolation event. */
  16  | function watchCsp(page: Page): string[] {
  17  |   const seen: string[] = []
  18  |   page.on('console', (m) => {
  19  |     if (/Content Security Policy|Refused to/i.test(m.text())) seen.push(m.text())
  20  |   })
  21  |   void page.addInitScript(() => {
  22  |     document.addEventListener('securitypolicyviolation', (e) => {
  23  |       ;(window as any).__csp = [...((window as any).__csp ?? []), `${e.violatedDirective} ${e.blockedURI}`]
  24  |     })
  25  |   })
  26  |   return seen
  27  | }
  28  | const violations = (page: Page) => page.evaluate(() => (window as any).__csp ?? [])
  29  | 
  30  | test.beforeEach(async ({ request }) => {
  31  |   await request.get(`${app()}/__test/reset`)
  32  | })
  33  | 
  34  | test.describe('standalone page', () => {
  35  |   test('loads under the production CSP with no violation, no inline script, no third-party request', async ({ page }) => {
  36  |     const consoleCsp = watchCsp(page)
  37  |     const external: string[] = []
  38  |     page.on('request', (r) => {
  39  |       if (!r.url().startsWith(app())) external.push(r.url())
  40  |     })
  41  |     await page.goto(`${app()}/drafting`)
  42  |     await expect(page.getByRole('heading', { name: /Drafting\s*>?\s*Overview/ })).toBeVisible()
  43  |     expect(await violations(page)).toEqual([])
  44  |     expect(consoleCsp).toEqual([])
  45  |     expect(external).toEqual([])
  46  |     expect(await page.locator('script:not([src])').count()).toBe(0)
  47  |   })
  48  | 
  49  |   test('/ redirects into /drafting and a reload of a deep link keeps the route (SPA rule, assetPrefix /)', async ({ page }) => {
  50  |     await page.goto(`${app()}/`)
  51  |     await expect(page).toHaveURL(/\/drafting$/)
  52  |     await page.goto(`${app()}/drafting/sections/sec-methodology?mode=draft`)
  53  |     await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible()
  54  |     await page.reload()
  55  |     await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible()
  56  |     // Firefox asks for /favicon.ico by itself when the page declares none.
  57  |     const failed = (await state(page)).served.filter((s) => s.status >= 400 && !s.path.startsWith('/api/') && !s.path.startsWith('/otel/') && s.path !== '/favicon.ico')
  58  |     expect(failed).toEqual([])
  59  |   })
  60  | 
  61  |   test('self-hosted fonts and assets load from /assets/', async ({ page }) => {
  62  |     await page.goto(`${app()}/drafting`)
  63  |     await page.waitForLoadState('networkidle')
  64  |     const served = (await state(page)).served.map((s) => s.path)
  65  |     expect(served.some((p) => /^\/assets\/.+\.(woff2?)$/.test(p))).toBe(true)
  66  |     expect(served.some((p) => /^\/assets\/.+\.css$/.test(p))).toBe(true)
  67  |   })
  68  | 
  69  |   test('without the shell no grant exists: writes stay disabled (access by permission, ADR 0008)', async ({ page }) => {
  70  |     watchCsp(page)
  71  |     await page.goto(`${app()}/drafting/sections/sec-methodology?mode=draft`)
  72  |     await expect(page.getByRole('button', { name: 'Ask AI' })).toBeDisabled()
  73  |     expect(await violations(page)).toEqual([])
  74  |   })
  75  | 
  76  |   test('a fixture run needs no API: the page makes no /api request by default (drafting.ai.live is off)', async ({ page }) => {
  77  |     await page.goto(`${app()}/drafting/ask`)
  78  |     await page.waitForLoadState('networkidle')
  79  |     expect((await state(page)).api).toEqual([])
  80  |   })
  81  | 
  82  |   // KNOWN DEFECT: the overview's white-on-#8b5cf6 approval link is below 4.5:1. `test.fail` keeps the suite green
  83  |   // while it stands and fails the run the day the colour is fixed: then delete the line.
  84  |   test('colour contrast (axe) on the overview', async ({ page }) => {
  85  |     test.fail()
  86  |     await page.goto(`${app()}/drafting`)
  87  |     await expect(page.getByRole('heading', { name: /Overview/ })).toBeVisible()
  88  |     const axe = (await import('axe-core')).default
  89  |     // The page's CSP forbids an injected script: lift it for this case only, as web-shell's browser suite does.
  90  |     await page.route(`${app()}/drafting`, async (route) => {
  91  |       const r = await route.fetch()
  92  |       const headers = { ...r.headers() }
  93  |       delete headers['content-security-policy']
  94  |       await route.fulfill({ response: r, headers })
  95  |     })
  96  |     await page.reload()
  97  |     await expect(page.getByRole('heading', { name: /Overview/ })).toBeVisible()
  98  |     await page.addScriptTag({ content: axe.source })
  99  |     const result = await page.evaluate(() => (window as any).axe.run(document.body, { runOnly: ['color-contrast'] }))
> 100 |     expect(result.violations.map((v: any) => v.nodes.map((n: any) => n.target.join(' ')))).toEqual([])
      |                                                                                            ^ Error: expect(received).toEqual(expected) // deep equality
  101 |   })
  102 | })
  103 | 
  104 | test.describe('the remote, loaded cross-origin as the shell does', () => {
  105 |   test('remoteEntry.js loads with its integrity and defines the container synchronously', async ({ page }) => {
  106 |     const failed: string[] = []
  107 |     page.on('requestfailed', (r) => failed.push(r.url()))
  108 |     await page.goto(host())
  109 |     await expect(page.locator('#out')).not.toBeEmpty()
  110 |     const probe = await page.evaluate(() => (window as any).__probe)
  111 |     expect(probe).toEqual({ type: 'object', isPromise: false, hasGet: true, hasInit: true })
  112 |     expect(failed).toEqual([])
  113 |   })
  114 | 
  115 |   test('the container exposes ./App', async ({ page }) => {
  116 |     await page.goto(host())
  117 |     await expect(page.locator('#out')).not.toBeEmpty()
  118 |     const factory = await page.evaluate(async () => {
  119 |       const c = (window as any).__platform_mfe_drafting
  120 |       return typeof (await c.get('./App'))
  121 |     })
  122 |     expect(factory).toBe('function')
  123 |   })
  124 | 
  125 |   test('a build whose bytes differ from the manifest integrity is refused', async ({ page }) => {
  126 |     await page.route(`${app()}/remoteEntry.js`, async (route) => {
  127 |       const r = await route.fetch()
  128 |       await route.fulfill({ response: r, body: `${await r.text()}\n/* tampered */` })
  129 |     })
  130 |     await page.goto(host())
  131 |     await expect(page.locator('#out')).not.toBeEmpty()
  132 |     expect((await page.evaluate(() => (window as any).__probe)).type).toBe('undefined')
  133 |   })
  134 | })
  135 | 
```