import { fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { useDismiss } from '../../../src/shared/hooks/useDismiss'
import { useFocusTrap } from '../../../src/shared/hooks/useFocusTrap'

function Popup() {
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(true)
  useDismiss(open, () => setOpen(false), { panelRef, trigger: '[data-pop]' })
  return (
    <>
      <button type="button" data-pop>
        Open
      </button>
      {open ? (
        <div ref={panelRef}>
          <p>Inside</p>
        </div>
      ) : null}
    </>
  )
}

function EmptyMenu() {
  const panelRef = useRef<HTMLDivElement>(null)
  useDismiss(true, () => undefined, { panelRef, trigger: '[data-menu]', menu: true })
  return <div ref={panelRef} />
}

function EmptyTrap() {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(true, ref)
  return (
    <div ref={ref}>
      <span>Empty</span>
    </div>
  )
}

describe('popup hooks', () => {
  it('ignores a press inside the panel or on its trigger, and closes on a press outside', () => {
    render(<Popup />)
    fireEvent.mouseDown(screen.getByText('Inside'))
    expect(screen.getByText('Inside')).toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByText('Inside')).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByText('Inside')).not.toBeInTheDocument()
  })

  it('ignores menu keys when the open panel has no items', () => {
    render(<EmptyMenu />)
    fireEvent.keyDown(document, { key: 'ArrowDown' })
    fireEvent.keyDown(document, { key: 'ArrowUp' })
  })

  it('ignores Tab when the trap has nothing to focus', () => {
    render(<EmptyTrap />)
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(screen.getByText('Empty')).toBeInTheDocument()
  })

  it('wraps Tab inside a dialog and ignores keys when the panel is not mounted', () => {
    function Trap() {
      const ref = useRef<HTMLDivElement>(null)
      useFocusTrap(true, ref)
      return (
        <div ref={ref}>
          <button type="button">First</button>
          <button type="button">Last</button>
        </div>
      )
    }
    function Detached() {
      const panelRef = useRef<HTMLDivElement>(null)
      useDismiss(true, () => undefined, { panelRef, trigger: '[data-missing]', menu: true })
      return <button type="button" data-missing>Missing</button>
    }
    render(<Trap />)
    screen.getByRole('button', { name: 'First' }).focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    screen.getByRole('button', { name: 'Last' }).focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }))
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Last' }))
    render(<Detached />)
    fireEvent.keyDown(document, { key: 'ArrowDown' })

    function DetachedTrap() {
      const ref = useRef<HTMLDivElement>(null)
      useFocusTrap(true, ref)
      return <span>Detached</span>
    }
    render(<DetachedTrap />)
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(screen.getByText('Detached')).toBeInTheDocument()
  })
})
