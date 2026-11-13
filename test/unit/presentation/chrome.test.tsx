import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from '../../../src/app/App'
import AppShellLayout from '../../../src/app/layouts/AppShellLayout'
import { createDependencies } from '../../../src/app/providers/dependencies'
import { BrandLogo } from '../../../src/presentation/components/BrandLogo'
import { LoadState, NotFound } from '../../../src/presentation/components/drafting/LoadState'
import { PageHeader, Panel } from '../../../src/presentation/components/drafting/ui'
import { DependenciesProvider } from '../../../src/presentation/dependencies'
import * as icons from '../../../src/presentation/components/NavIcons'
import { startPlatform } from '../../fixtures/platform'

describe('drafting chrome', () => {
  it('shows a failed load and a quiet load', () => {
    const retry = () => undefined
    const { rerender } = render(<LoadState failed retry={retry} />)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    rerender(<LoadState failed={false} retry={retry} />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    render(<NotFound>Missing.</NotFound>)
    expect(screen.getByText('Missing.')).toBeInTheDocument()
  })

  it('renders a title without a section, a panel without a title, and both logo variants', () => {
    render(
      <>
        <PageHeader title="Drafting" />
        <Panel>Body</Panel>
        <Panel actions={<span>Extra</span>}>With actions</Panel>
        <BrandLogo />
        <BrandLogo variant="main" theme="dark" />
        {Object.values(icons).map((Icon) => (
          <Icon key={Icon.name} />
        ))}
      </>,
    )
    expect(screen.getByRole('heading', { name: 'Drafting' })).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
    expect(screen.getByText('Extra')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Beyond Code' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'BCBP Solutions' })).toBeInTheDocument()
  })

  it('opens the standalone router when nothing else provides one', async () => {
    render(<App userLabel="Ada Lovelace" />)
    expect(await screen.findByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
  })

  it('sends standalone logout to the sign-in page when the shell is absent', async () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => undefined)
    render(<App userLabel="Ada Lovelace" />)
    fireEvent.click(await screen.findByRole('button', { name: /Ada Lovelace/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Logout' }))
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/'))
    assign.mockRestore()
  })

  it('uses the layout logout when the page does not pass one', async () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => undefined)
    render(
      <DependenciesProvider value={createDependencies()}>
        <MemoryRouter>
          <AppShellLayout userLabel="Ada Lovelace" />
        </MemoryRouter>
      </DependenciesProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Ada Lovelace/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Logout' }))
    expect(assign).toHaveBeenCalledWith('/')
    assign.mockRestore()
  })

  it('opens the sidebar group when the path enters drafting or tenders', () => {
    function Jump() {
      const navigate = useNavigate()
      return (
        <>
          <button type="button" onClick={() => navigate('/tenders')}>
            Go tenders
          </button>
          <button type="button" onClick={() => navigate('/tenders/intake')}>
            Go intake
          </button>
          <button type="button" onClick={() => navigate('/dashboard')}>
            Go dashboard
          </button>
          <button type="button" onClick={() => navigate('/dashboard/user-management')}>
            Go users
          </button>
          <button type="button" onClick={() => navigate('/drafting')}>
            Go drafting
          </button>
          <button type="button" onClick={() => navigate('/notes')}>
            Go notes
          </button>
          <AppShellLayout userLabel="Ada Lovelace" onLogout={() => undefined} />
        </>
      )
    }
    render(
      <DependenciesProvider value={createDependencies()}>
        <MemoryRouter initialEntries={['/notes']}>
          <Jump />
        </MemoryRouter>
      </DependenciesProvider>,
    )
    expect(screen.getByRole('button', { name: 'Tenders' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Go tenders' }))
    expect(screen.getByRole('button', { name: 'Tenders' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('searchbox', { name: 'Search tenders…' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Go intake' }))
    expect(screen.getByRole('searchbox', { name: 'Search tenders…' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Go dashboard' }))
    fireEvent.click(screen.getByRole('button', { name: 'Go users' }))
    expect(screen.getByRole('searchbox', { name: 'Search users by name or email…' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Go drafting' }))
    expect(screen.getByRole('button', { name: 'Drafting' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('searchbox', { name: 'Search sections…' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Go notes' }))
    expect(screen.getByRole('button', { name: 'Drafting' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('searchbox', { name: 'Search sections…' })).toBeInTheDocument()
  })

  it('uses the signed-in name when the shell does not pass a label', async () => {
    startPlatform({ user: { sub: 'only-name', name: 'Only Name' } })
    render(
      <MemoryRouter initialEntries={['/drafting']}>
        <Routes>
          <Route path="/drafting/*" element={<App />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('button', { name: /Only Name/ })).toBeInTheDocument()
  })

  it('mounts the standalone router under a workspace slug', async () => {
    window.history.pushState({}, '', '/t/acme/drafting')
    render(<App userLabel="Bo" />)
    expect(await screen.findByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
    window.history.pushState({}, '', '/')
  })
})
