import { useEffect, useRef } from 'react'

/** A-1 to A-4 are read again when the tab regains focus after this long (prompt "Live progress and caching"). */
export const REFETCH_AFTER_MS = 60_000

/** Calls `refetch` when the window regains focus and the last read is older than `afterMs`. */
export function useRefetchOnFocus(refetch: () => void, afterMs: number = REFETCH_AFTER_MS): void {
  const last = useRef<number | undefined>(undefined)
  const latest = useRef(refetch)
  useEffect(() => {
    latest.current = refetch
  })
  useEffect(() => {
    last.current = Date.now()
    const onFocus = () => {
      if (Date.now() - last.current! < afterMs) return
      last.current = Date.now()
      latest.current()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [afterMs])
}
