// The production build in a real browser under the image's own headers and CSP: the checks happy-dom cannot make.
import { expect, test, type Page } from '@playwright/test'

const app = () => process.env.BROWSER_APP_URL!
const host = () => process.env.BROWSER_HOST_URL!

interface State {
  csp: unknown[]
  otel: unknown[]
  api: { method: string; path: string }[]
  served: { path: string; status: number }[]
}
const state = async (page: Page): Promise<State> => (await page.request.get(`${app()}/__test/state`)).json()

/** Browser-side CSP violations, which Playwright sees as console errors and the securitypolicyviolation event. */
function watchCsp(page: Page): string[] {
  const seen: string[] = []
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) seen.push(m.text())
  })
  void page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      ;(window as any).__csp = [...((window as any).__csp ?? []), `${e.violatedDirective} ${e.blockedURI}`]
    })
  })
  return seen
}
const violations = (page: Page) => page.evaluate(() => (window as any).__csp ?? [])

test.beforeEach(async ({ request }) => {
  await request.get(`${app()}/__test/reset`)
})

test.describe('standalone page', () => {
  test('loads under the production CSP with no violation, no inline script, no third-party request', async ({ page }) => {
    const consoleCsp = watchCsp(page)
    const external: string[] = []
    page.on('request', (r) => {
      if (!r.url().startsWith(app())) external.push(r.url())
    })
    await page.goto(`${app()}/drafting`)
    await expect(page.getByRole('heading', { name: /Drafting\s*>?\s*Overview/ })).toBeVisible()
    expect(await violations(page)).toEqual([])
    expect(consoleCsp).toEqual([])
    expect(external).toEqual([])
    expect(await page.locator('script:not([src])').count()).toBe(0)
  })

  test('/ redirects into /drafting and a reload of a deep link keeps the route (SPA rule, assetPrefix /)', async ({ page }) => {
    await page.goto(`${app()}/`)
    await expect(page).toHaveURL(/\/drafting$/)
    await page.goto(`${app()}/drafting/sections/sec-methodology?mode=draft`)
    await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible()
    // Firefox asks for /favicon.ico by itself when the page declares none.
    const failed = (await state(page)).served.filter((s) => s.status >= 400 && !s.path.startsWith('/api/') && !s.path.startsWith('/otel/') && s.path !== '/favicon.ico')
    expect(failed).toEqual([])
  })

  test('self-hosted fonts and assets load from /assets/', async ({ page }) => {
    await page.goto(`${app()}/drafting`)
    await page.waitForLoadState('networkidle')
    const served = (await state(page)).served.map((s) => s.path)
    expect(served.some((p) => /^\/assets\/.+\.(woff2?)$/.test(p))).toBe(true)
    expect(served.some((p) => /^\/assets\/.+\.css$/.test(p))).toBe(true)
  })

  test('without the shell no grant exists: writes stay disabled (access by permission, ADR 0008)', async ({ page }) => {
    watchCsp(page)
    await page.goto(`${app()}/drafting/sections/sec-methodology?mode=draft`)
    await expect(page.getByRole('button', { name: 'Ask AI' })).toBeDisabled()
    expect(await violations(page)).toEqual([])
  })

  test('a fixture run needs no API: the page makes no /api request by default (drafting.ai.live is off)', async ({ page }) => {
    await page.goto(`${app()}/drafting/ask`)
    await page.waitForLoadState('networkidle')
    expect((await state(page)).api).toEqual([])
  })

  // KNOWN DEFECT: the overview's white-on-#8b5cf6 approval link is below 4.5:1. `test.fail` keeps the suite green
  // while it stands and fails the run the day the colour is fixed: then delete the line.
  test('colour contrast (axe) on the overview', async ({ page }) => {
    test.fail()
    await page.goto(`${app()}/drafting`)
    await expect(page.getByRole('heading', { name: /Overview/ })).toBeVisible()
    const axe = (await import('axe-core')).default
    // The page's CSP forbids an injected script: lift it for this case only, as web-shell's browser suite does.
    await page.route(`${app()}/drafting`, async (route) => {
      const r = await route.fetch()
      const headers = { ...r.headers() }
      delete headers['content-security-policy']
      await route.fulfill({ response: r, headers })
    })
    await page.reload()
    await expect(page.getByRole('heading', { name: /Overview/ })).toBeVisible()
    await page.addScriptTag({ content: axe.source })
    const result = await page.evaluate(() => (window as any).axe.run(document.body, { runOnly: ['color-contrast'] }))
    expect(result.violations.map((v: any) => v.nodes.map((n: any) => n.target.join(' ')))).toEqual([])
  })
})

test.describe('the remote, loaded cross-origin as the shell does', () => {
  test('remoteEntry.js loads with its integrity and defines the container synchronously', async ({ page }) => {
    const failed: string[] = []
    page.on('requestfailed', (r) => failed.push(r.url()))
    await page.goto(host())
    await expect(page.locator('#out')).not.toBeEmpty()
    const probe = await page.evaluate(() => (window as any).__probe)
    expect(probe).toEqual({ type: 'object', isPromise: false, hasGet: true, hasInit: true })
    expect(failed).toEqual([])
  })

  test('the container exposes ./App', async ({ page }) => {
    await page.goto(host())
    await expect(page.locator('#out')).not.toBeEmpty()
    const factory = await page.evaluate(async () => {
      const c = (window as any).__platform_mfe_drafting
      return typeof (await c.get('./App'))
    })
    expect(factory).toBe('function')
  })

  test('a build whose bytes differ from the manifest integrity is refused', async ({ page }) => {
    await page.route(`${app()}/remoteEntry.js`, async (route) => {
      const r = await route.fetch()
      await route.fulfill({ response: r, body: `${await r.text()}\n/* tampered */` })
    })
    await page.goto(host())
    await expect(page.locator('#out')).not.toBeEmpty()
    expect((await page.evaluate(() => (window as any).__probe)).type).toBe('undefined')
  })
})
