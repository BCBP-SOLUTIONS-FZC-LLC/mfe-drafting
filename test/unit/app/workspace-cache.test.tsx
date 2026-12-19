import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { act, useEffect } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { WorkspaceCacheGuard } from '../../../src/app/routes/DraftingRoutes'
import { startPlatform } from '../../fixtures/platform'

const nav: { go: (to: string) => void } = { go: () => undefined }
function Nav() {
  const navigate = useNavigate()
  useEffect(() => {
    nav.go = (to) => void navigate(to)
  }, [navigate])
  return null
}

describe('WorkspaceCacheGuard', () => {
  afterEach(() => window.history.replaceState({}, '', '/'))

  it('empties the query cache when the workspace in the URL changes, and not otherwise', () => {
    startPlatform()
    const client = new QueryClient()
    client.setQueryData(['x'], 1)
    window.history.replaceState({}, '', '/t/acme/drafting')
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <WorkspaceCacheGuard />
          <Nav />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    act(() => nav.go('/ask'))
    expect(client.getQueryData(['x'])).toBe(1)
    window.history.replaceState({}, '', '/t/globex/drafting')
    act(() => nav.go('/'))
    expect(client.getQueryData(['x'])).toBeUndefined()
  })
})
