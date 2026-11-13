import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { slugFromPath } from '@bcbp-solutions-fzc-llc/frontend-sdk/auth'
import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import { formatNumber } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { MFEErrorBoundary, useT, useWorkspace } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../shared/constants/app'
import { BrandLogo } from '../../presentation/components/BrandLogo'
import {
  IconBell,
  IconChevronDown,
  IconHome,
  IconPowerSimple,
  IconSearch,
  IconSidebar,
  IconThemeMode,
  IconDrafting,
  IconInbox,
  IconList,
  IconTenders,
  IconUsers,
} from '../../presentation/components/NavIcons'
import { ThemePicker } from '../../presentation/components/ThemePicker'
import type { AppThemeId } from '../../shared/ui/themes'
import { auraModeFromAppTheme } from '../../shared/ui/themes'
import {
  showAppTheme,
  dashBorderClass,
  dashHeaderClass,
  dashShellClass,
  dashSidebarClass,
  dashSurfaceClass,
  logoThemeFromAppTheme,
  toggleThemeMode,
  type ThemeMode,
} from '../../presentation/theme/themeMode'
import { useDraftingInfo } from '../../presentation/features/useDraftingData'
import { useDismiss } from '../../shared/hooks/useDismiss'
import { useMemberAccess } from '../../presentation/features/useMemberAccess'
import { goToSignIn } from '../../infrastructure/auth/signIn'
import { readStoredAppTheme, saveAppTheme } from '../../infrastructure/storage/themePreference'
import type { AppShellOutletContext } from '../../shared/types/appShellContext'

type AppShellLayoutProps = {
  userLabel?: string
  onLogout?: () => void
}

function userInitials(name: string) {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return (parts[0]?.[0] ?? 'U').toUpperCase() + (parts[1]?.[0] ?? parts[0]?.[1] ?? '').toUpperCase()
}

function formatDisplayName(name: string) {
  const local = name.split('@')[0] ?? name
  const parts = local.split(/[._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0]!.toUpperCase()}${parts[0]!.slice(1)} ${parts[1]![0]!.toUpperCase()}.`
  }
  return local
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors ${
    isActive
      ? 'bg-aura-primary-soft text-aura-primary'
      : 'text-aura-muted hover:bg-aura-hover hover:text-aura-text'
  }`
}

function subNavLinkClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-2.5 px-3 py-2 text-sm font-medium no-underline transition-colors ms-4 border-s border-aura-border ps-3 ${
    isActive ? 'text-aura-primary' : 'text-aura-muted hover:text-aura-text'
  }`
}

function UserMenuItem({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: ReactNode
  label: string
  hint?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-start text-sm text-aura-text hover:bg-aura-hover"
    >
      <span className="text-aura-muted">{icon}</span>
      <span className="min-w-0 flex-1">{label}</span>
      {hint ? <span className="text-xs text-aura-muted">{hint}</span> : null}
    </button>
  )
}

function defaultLogout() {
  goToSignIn()
}

export default function AppShellLayout({
  userLabel: userLabelProp,
  onLogout = defaultLogout,
}: AppShellLayoutProps) {
  const t = useT(APP_ID)
  const { canView: canViewMembers } = useMemberAccess()
  const userLabel = userLabelProp ?? t('user.default')
  const location = useLocation()
  const [search, setSearch] = useState('')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [appTheme, setAppTheme] = useState<AppThemeId>(() => readStoredAppTheme())
  const [themePickerOpen, setThemePickerOpen] = useState(false)
  const userMenuPanelRef = useRef<HTMLDivElement>(null)
  const notesPanelRef = useRef<HTMLDivElement>(null)
  const themeMode: ThemeMode = auraModeFromAppTheme(appTheme)

  const workspace = useWorkspace()
  const auth = tryGetConfig()?.auth
  const slug = workspace?.slug ?? (auth ? slugFromPath(location.pathname, auth) : undefined)
  const workspaceRoot = auth && slug ? `${auth.workspacePathPrefix}${slug}` : ''
  function openApp(appId: string, suffix: string) {
    navigate(appId, `${workspaceRoot}${suffix}`)
  }

  const info = useDraftingInfo()
  const isUserManagement = location.pathname.includes('/user-management')
  const isTenders = location.pathname.includes('/tenders')
  const isDrafting = location.pathname.includes('/drafting')
  const [tendersMenuOpen, setTendersMenuOpen] = useState(isTenders)
  const [draftingMenuOpen, setDraftingMenuOpen] = useState(isDrafting)
  const [sawTenders, setSawTenders] = useState(isTenders)
  const [sawDrafting, setSawDrafting] = useState(isDrafting)
  if (isTenders !== sawTenders) {
    setSawTenders(isTenders)
    if (isTenders) setTendersMenuOpen(true)
  }
  if (isDrafting !== sawDrafting) {
    setSawDrafting(isDrafting)
    if (isDrafting) setDraftingMenuOpen(true)
  }

  useEffect(() => {
    showAppTheme(appTheme)
  }, [appTheme])

  const chooseTheme = useCallback((themeId: AppThemeId) => {
    setAppTheme(themeId)
    saveAppTheme(themeId)
  }, [])

  const closeUserMenu = useCallback(() => setUserMenuOpen(false), [])
  const closeNotes = useCallback(() => setNotesOpen(false), [])
  useDismiss(userMenuOpen, closeUserMenu, { panelRef: userMenuPanelRef, trigger: '[data-user-menu-trigger]', menu: true })
  useDismiss(notesOpen, closeNotes, { panelRef: notesPanelRef, trigger: '[data-notifications-trigger]' })

  function toggleUserMenu() {
    setUserMenuOpen((open) => !open)
  }

  const profileMenu = userMenuOpen ? (
    <div
      ref={userMenuPanelRef}
      role="menu"
      className={`absolute end-0 top-[calc(100%+0.35rem)] z-50 min-w-[14.5rem] rounded-xl border py-1 shadow-lg ${dashBorderClass} ${dashSurfaceClass}`}
    >
      <UserMenuItem
        icon={<IconThemeMode className="h-4 w-4" />}
        label={t('userMenu.themeMode')}
        hint={themeMode === 'dark' ? t('userMenu.themeDark') : t('userMenu.themeLight')}
        onClick={() => chooseTheme(toggleThemeMode(themeMode))}
      />
      <div className={`my-1 border-t ${dashBorderClass}`} role="separator" />
      <UserMenuItem
        icon={<IconPowerSimple className="h-4 w-4" />}
        label={t('userMenu.logout')}
        onClick={() => {
          setUserMenuOpen(false)
          onLogout()
        }}
      />
    </div>
  ) : null

  const outletContext: AppShellOutletContext = { search }

  return (
    <div className={`min-h-dvh font-sans ${dashShellClass}`}>
      <aside
        className={`fixed inset-y-0 start-0 z-40 flex w-[17.5rem] flex-col transition-transform duration-200 ease-out ${dashSidebarClass} ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full pointer-events-none'
        }`}
        aria-hidden={!sidebarOpen}
      >
        <div className="flex justify-center px-4 pb-4 pt-5">
          <BrandLogo variant="main" theme={logoThemeFromAppTheme(appTheme)} className="!mix-blend-normal" />
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pt-3">
          <p className="px-2 pb-1 text-[0.65rem] font-semibold uppercase tracking-wider text-aura-muted">
            {t('nav.menu')}
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => openApp('dashboard', '/dashboard')}
              className={`${navLinkClass({ isActive: /\/dashboard\/?$/.test(location.pathname) })} w-full cursor-pointer text-start`}
            >
              <IconHome className="h-[1.125rem] w-[1.125rem]" />
              {t('nav.dashboard')}
            </button>
            <div>
              <button
                type="button"
                onClick={() => setTendersMenuOpen((open) => !open)}
                className={`${navLinkClass({ isActive: isTenders })} w-full`}
                aria-expanded={tendersMenuOpen}
                aria-controls="tenders-submenu"
              >
                <IconTenders className="h-[1.125rem] w-[1.125rem]" />
                <span className="flex-1 text-start">{t('nav.tenders')}</span>
                <IconChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${tendersMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {tendersMenuOpen ? (
                <div id="tenders-submenu" className="mt-1 space-y-1">
                  <button
                    type="button"
                    onClick={() => openApp('tenders', '/tenders')}
                    className={`${subNavLinkClass({ isActive: /\/tenders\/?$/.test(location.pathname) })} w-full cursor-pointer text-start`}
                  >
                    <IconList className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.allTenders')}
                  </button>
                  <button
                    type="button"
                    onClick={() => openApp('tenders', '/tenders/intake')}
                    className={`${subNavLinkClass({ isActive: location.pathname.includes('/tenders/intake') })} w-full cursor-pointer text-start`}
                  >
                    <IconInbox className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.intake')}
                  </button>
                </div>
              ) : null}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setDraftingMenuOpen((open) => !open)}
                className={`${navLinkClass({ isActive: isDrafting })} w-full`}
                aria-expanded={draftingMenuOpen}
                aria-controls="drafting-submenu"
              >
                <IconDrafting className="h-[1.125rem] w-[1.125rem]" />
                <span className="flex-1 text-start">{t('nav.drafting')}</span>
                <IconChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${draftingMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {draftingMenuOpen ? (
                <div id="drafting-submenu" className="mt-1 space-y-1">
                  <NavLink to="/drafting" end className={subNavLinkClass}>
                    <IconList className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.overview')}
                  </NavLink>
                  <NavLink to="/drafting/sections/sec-methodology?mode=draft" className={subNavLinkClass}>
                    <IconDrafting className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.section')}
                  </NavLink>
                  <NavLink to="/drafting/generate/gen-tech-1" className={subNavLinkClass}>
                    <IconInbox className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.generation')}
                  </NavLink>
                  <NavLink to="/drafting/approve/apr-tech-1" className={subNavLinkClass}>
                    <IconUsers className="h-[1.125rem] w-[1.125rem]" />
                    {t('nav.approve')}
                  </NavLink>
                </div>
              ) : null}
            </div>
            {canViewMembers ? (
              <button
                type="button"
                onClick={() => openApp('dashboard', '/dashboard/user-management')}
                className={`${navLinkClass({ isActive: isUserManagement })} w-full cursor-pointer text-start`}
              >
                <IconUsers className="h-[1.125rem] w-[1.125rem]" />
                {t('nav.userManagement')}
              </button>
            ) : null}
          </div>
        </nav>
        <button
          type="button"
          onClick={() => onLogout()}
          className="mx-3 mb-5 mt-2 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-aura-muted hover:bg-aura-hover hover:text-aura-text"
        >
          <IconPowerSimple />
          {t('nav.logout')}
        </button>
      </aside>

      <div
        className={`flex min-h-dvh min-w-0 flex-col transition-[padding] duration-200 ease-out ${
          sidebarOpen ? 'ps-[17.5rem]' : 'ps-0'
        }`}
      >
        <header
          className={`sticky top-0 z-30 flex flex-wrap items-center gap-2 px-4 py-2.5 md:gap-3 md:px-5 ${dashHeaderClass}`}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            className="inline-flex cursor-pointer rounded-lg p-2 text-aura-muted hover:bg-aura-hover"
            aria-label={sidebarOpen ? t('header.hideSidebar') : t('header.showSidebar')}
            aria-expanded={sidebarOpen}
          >
            <IconSidebar />
          </button>

          <div className="relative min-w-[12rem] flex-1 md:max-w-xl">
            <IconSearch className="pointer-events-none absolute start-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-aura-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isUserManagement
                  ? t('header.searchUsers')
                  : isTenders
                    ? t('header.searchTenders')
                    : t('header.searchDrafting')
              }
              className="w-full rounded-full border border-aura-border bg-aura-canvas py-2.5 ps-10 pe-4 text-sm text-aura-text outline-none ring-1 ring-transparent focus:border-aura-primary/40 focus:bg-aura-surface focus:ring-aura-primary/25"
              aria-label={
                isUserManagement
                  ? t('header.searchUsers')
                  : isTenders
                    ? t('header.searchTenders')
                    : t('header.searchDrafting')
              }
            />
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-1 sm:gap-2">
            <div className="relative">
              <button
                type="button"
                data-notifications-trigger
                className="relative rounded-lg p-2 text-aura-muted hover:bg-aura-hover"
                aria-expanded={notesOpen}
                aria-haspopup="menu"
                onClick={() => setNotesOpen((open) => !open)}
                aria-label={info ? t('header.notificationsUnread', { count: formatNumber(info.unreadNotifications) }) : t('header.notifications')}
              >
                <IconBell className="h-5 w-5 text-aura-text" />
                <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[0.55rem] font-bold text-white">
                  {info ? formatNumber(info.unreadNotifications) : null}
                </span>
              </button>
              {notesOpen ? (
                <div
                  ref={notesPanelRef}
                  role="menu"
                  className={`absolute end-0 top-[calc(100%+0.35rem)] z-50 w-80 rounded-xl border py-1 shadow-lg ${dashBorderClass} ${dashSurfaceClass}`}
                >
                  {info && info.items.length > 0 ? (
                    info.items.map((item) => (
                      <Link
                        key={item.id}
                        role="menuitem"
                        to={`/drafting/sections/${item.sectionId}`}
                        onClick={() => setNotesOpen(false)}
                        className="block px-3 py-2 text-start text-sm text-aura-text no-underline hover:bg-aura-hover"
                      >
                        <span className="font-medium">{item.author}</span>
                        <span className="mt-0.5 block text-xs text-aura-muted">
                          {item.sectionName}: {item.body}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <p className="m-0 px-3 py-2 text-sm text-aura-muted">{t('header.notificationsEmpty')}</p>
                  )}
                </div>
              ) : null}
            </div>
            <ThemePicker
              activeThemeId={appTheme}
              open={themePickerOpen}
              onOpenChange={setThemePickerOpen}
              onSelect={chooseTheme}
            />
            <span
              role="status"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${dashBorderClass} bg-aura-canvas`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {t('header.available')}
            </span>
            <div className="relative">
              <button
                type="button"
                data-user-menu-trigger
                onClick={toggleUserMenu}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg py-1 ps-1 pe-2 ${dashBorderClass}`}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-aura-primary text-xs font-bold text-white">
                  {userInitials(userLabel)}
                </span>
                <span className="hidden text-sm font-medium text-aura-text sm:inline">
                  {formatDisplayName(userLabel)}
                </span>
                <IconChevronDown className="h-4 w-4 text-aura-muted" />
              </button>
              {profileMenu}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          <MFEErrorBoundary mfe={APP_ID} resetKeys={[location.pathname]}>
            <Outlet context={outletContext} />
          </MFEErrorBoundary>
        </main>
      </div>
    </div>
  )
}
