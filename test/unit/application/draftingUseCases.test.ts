import { renderHook } from '@testing-library/react'
import { initializeI18n, setLocale, t } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { describe, expect, it, vi } from 'vitest'
import { createDependencies } from '../../../src/app/providers/dependencies'
import { workspaceBasename } from '../../../src/app/routes/DraftingRoutes'
import { goToSignIn, signInUrl } from '../../../src/infrastructure/auth/signIn'
import { draftingSession } from '../../../src/infrastructure/fixtures/draftingRepository'
import { saveAppTheme, readStoredAppTheme, readStoredThemeMode } from '../../../src/infrastructure/storage/themePreference'
import { recordStepUpResult } from '../../../src/infrastructure/telemetry/metrics'
import { useDependencies } from '../../../src/presentation/dependencies'
import { useMemberAccess } from '../../../src/presentation/features/useMemberAccess'
import { applyThemeMode, logoThemeFromAppTheme, toggleThemeMode } from '../../../src/presentation/theme/themeMode'
import { APP_ID } from '../../../src/shared/constants/app'
import { isAuraTheme, isThemeDark } from '../../../src/shared/ui/themes'
import { startPlatform } from '../../fixtures/platform'

const signal = new AbortController().signal

describe('drafting use cases', () => {
  function cases() {
    return createDependencies().useCases
  }

  it('reads the session through every query', async () => {
    const useCases = cases()
    const sections = await useCases.listSections.execute({ signal })
    expect(sections.map((section) => section.id)).toContain('sec-methodology')
    expect(useCases.listSections.current()).toEqual(sections)
    expect(await useCases.getSection.execute('sec-exec', { signal })).toMatchObject({ heading: 'What this proposal delivers' })
    expect(useCases.getSection.current('missing')).toBeNull()
    expect((await useCases.listJobs.execute({ signal })).length).toBeGreaterThan(0)
    expect(useCases.getJob.current('gen-quota')?.status).toBe('suspended')
    expect(await useCases.getApproval.execute('apr-tech-1', { signal })).toMatchObject({ signed: false })
    expect((await useCases.getInfo.execute({ signal })).unreadNotifications).toBe(3)

    const aborted = new AbortController()
    aborted.abort()
    await expect(useCases.listSections.execute({ signal: aborted.signal })).rejects.toBeDefined()
    await expect(useCases.getSection.execute('sec-exec', { signal: aborted.signal })).rejects.toBeDefined()
    await expect(useCases.listJobs.execute({ signal: aborted.signal })).rejects.toBeDefined()
    await expect(useCases.getJob.execute('gen-tech-1', { signal: aborted.signal })).rejects.toBeDefined()
    await expect(useCases.getApproval.execute('apr-tech-1', { signal: aborted.signal })).rejects.toBeDefined()
    await expect(useCases.getInfo.execute({ signal: aborted.signal })).rejects.toBeDefined()
  })

  it('applies every section command and ignores unknown ids', () => {
    const useCases = cases()
    const session = draftingSession()
    let notices = 0
    const stop = session.subscribe(() => {
      notices += 1
    })

    useCases.changeSection.viewVersion('sec-methodology', 13)
    expect(session.currentSection('sec-methodology')?.viewingVersion).toBe(13)
    expect(useCases.saveSection.execute('sec-methodology')).toBe('saved')

    useCases.changeSection.merge('sec-exec')
    expect(session.currentSection('sec-exec')).toMatchObject({ version: 4, viewingVersion: 4 })
    useCases.changeSection.discard('missing')
    useCases.changeSection.merge('missing')

    useCases.changeSection.removeClaim('sec-methodology', 'uc-1')
    useCases.changeSection.removeClaim('sec-methodology', 'uc-1')
    expect(session.currentSection('sec-methodology')?.unsupportedClaims[0]?.disposition).toBe('removed')

    useCases.changeSection.acceptClaim('sec-risk', 'missing-claim')
    useCases.changeSection.ignoreGap('sec-methodology', 'gap-1')
    useCases.changeSection.ignoreGap('sec-methodology', 'gap-1')
    expect(session.currentSection('sec-methodology')?.gaps[0]?.disposition).toBe('ignored')
    useCases.changeSection.requestGap('sec-risk', 'gap-risk-1')
    expect(session.currentSection('sec-risk')?.gaps[0]?.disposition).toBe('requested')

    useCases.changeSection.insertParagraph('sec-exec', 'Added through the use case.')
    expect(session.currentSection('sec-exec')?.paragraphs).toContain('Added through the use case.')
    useCases.changeSection.addComment('sec-exec', 'You', 'A note.')
    const added = session.currentSection('sec-exec')?.comments.at(-1)
    expect(added?.body).toBe('A note.')
    useCases.changeSection.resolveComment('sec-exec', added!.id)
    expect(session.currentSection('sec-exec')?.comments.at(-1)?.status).toBe('resolved')
    useCases.changeSection.removeClaim('sec-exec', 'missing-claim')
    useCases.changeSection.ignoreGap('sec-exec', 'missing-gap')
    useCases.changeSection.ignoreGap('sec-methodology', 'missing-gap')
    useCases.changeSection.requestGap('sec-methodology', 'missing-gap')
    useCases.changeSection.removeClaim('sec-methodology', 'missing-claim')
    useCases.changeSection.acceptClaim('sec-methodology', 'missing-claim')
    useCases.changeSection.submitForReview('sec-risk')
    expect(session.currentSection('sec-risk')?.reviewStatus).toBe('in_review')
    useCases.changeSection.submitDecision('sec-risk', 'Approve', '   ')
    expect(session.currentSection('sec-risk')?.reviewDecision).toBe('Approve')
    const before = session.currentSection('sec-risk')?.comments.length
    useCases.changeSection.submitDecision('sec-exec', 'Return To Draft', '  Please revise.  ')
    expect(session.currentSection('sec-exec')?.comments.at(-1)?.body).toBe('Please revise.')
    expect(session.currentSection('sec-risk')?.comments.length).toBe(before)

    expect(useCases.approveOutline.execute('missing')).toBeNull()
    expect(useCases.signApproval.execute('missing')).toBeNull()
    expect(notices).toBeGreaterThan(0)
    stop()
  })
})

describe('runtime helpers', () => {
  it('builds the workspace basename and the sign-in url from runtime config', () => {
    expect(workspaceBasename('/drafting')).toBe('')
    expect(workspaceBasename('/t/acme/drafting')).toBe('/t/acme')
    expect(signInUrl()).toBe('/')
    startPlatform({ config: { auth: { signInUrl: 'http://localhost:5001/' } } })
    expect(signInUrl()).toBe('http://localhost:5001')
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => undefined)
    goToSignIn()
    expect(assign).toHaveBeenCalledWith('http://localhost:5001')
    assign.mockRestore()
  })

  it('stores an Aura theme and leaves the mode alone for a daisy theme', () => {
    expect(readStoredThemeMode()).toBe('light')
    saveAppTheme('dark')
    expect(readStoredAppTheme()).toBe('dark')
    expect(readStoredThemeMode()).toBe('dark')
    saveAppTheme('cupcake')
    expect(readStoredAppTheme()).toBe('cupcake')
    expect(readStoredThemeMode()).toBe('dark')
    expect(isAuraTheme('dark')).toBe(true)
    expect(isAuraTheme('cupcake')).toBe(false)
    expect(isThemeDark('dark')).toBe(true)
    expect(isThemeDark('light')).toBe(false)
    expect(isThemeDark('not-a-theme')).toBe(false)
    applyThemeMode('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(toggleThemeMode('dark')).toBe('light')
    expect(logoThemeFromAppTheme('light')).toBe('light')
  })

  it('loads an empty catalog for a non-English locale and still falls back to English', async () => {
    await initializeI18n({ defaultLocale: 'en', supported: ['en', 'fr'] })
    await setLocale('fr')
    expect(t(APP_ID, 'section.save')).toBe('Save Draft')
  })

  it('refuses useDependencies outside the provider and hides member management when read-only', () => {
    expect(() => renderHook(() => useDependencies())).toThrow(/DependenciesProvider/)
    const platform = startPlatform({ permissions: ['manage:members'], context: { readOnly: true } })
    const { result } = renderHook(() => useMemberAccess(), { wrapper: platform.Wrapper })
    expect(result.current).toEqual({ canView: true, canManage: false })
    recordStepUpResult('failure')
  })
})
