import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRefetchOnFocus } from '../../../src/presentation/features/useRefetchOnFocus'

afterEach(() => vi.useRealTimers())

describe('useRefetchOnFocus', () => {
  it('refetches on focus only after the interval, and not after unmount', () => {
    vi.useFakeTimers()
    const refetch = vi.fn()
    const { unmount } = renderHook(() => useRefetchOnFocus(refetch))
    window.dispatchEvent(new Event('focus'))
    expect(refetch).not.toHaveBeenCalled()
    vi.advanceTimersByTime(61_000)
    window.dispatchEvent(new Event('focus'))
    expect(refetch).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new Event('focus'))
    expect(refetch).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(61_000)
    unmount()
    window.dispatchEvent(new Event('focus'))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
