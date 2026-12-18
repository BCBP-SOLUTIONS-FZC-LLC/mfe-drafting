import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../../src/app/App'
import { LoadState, NotFound } from '../../../src/presentation/components/drafting/LoadState'
import { PageHeader, Panel } from '../../../src/presentation/components/drafting/ui'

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

  it('renders a title without a section, and a panel without a title', () => {
    render(
      <>
        <PageHeader title="Drafting" />
        <Panel>Body</Panel>
        <Panel actions={<span>Extra</span>}>With actions</Panel>
      </>,
    )
    expect(screen.getByRole('heading', { name: 'Drafting' })).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
    expect(screen.getByText('Extra')).toBeInTheDocument()
  })

  it('opens the standalone router when nothing else provides one', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
  })

  it('mounts the standalone router under a workspace slug', async () => {
    window.history.pushState({}, '', '/t/acme/drafting')
    render(<App />)
    expect(await screen.findByRole('heading', { name: /Drafting\s+Overview/ })).toBeInTheDocument()
    window.history.pushState({}, '', '/')
  })
})
