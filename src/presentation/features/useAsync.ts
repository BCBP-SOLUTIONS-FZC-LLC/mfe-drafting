import { useCallback, useEffect, useState } from 'react'

export type Async<T> = { data?: T; error?: unknown; loading: boolean; reload: () => void }

type Settled<T> = { token: string; data?: T; error?: unknown }

/**
 * One read with its error kept (a ProblemError is shown by code). A newer load or leaving the page aborts the
 * older one; the data of the last good read stays while a reload is under way. `key` names what is read; `load` undefined means nothing to read.
 */
export function useAsync<T>(load: ((signal: AbortSignal) => Promise<T>) | undefined, key: string): Async<T> {
  const [attempt, setAttempt] = useState(0)
  // A new token per (key, attempt): a result is current only when it carries the token of this render's read.
  const token = `${key}#${attempt}`
  const [settled, setSettled] = useState<Settled<T>>({ token: '' })
  useEffect(() => {
    if (!load) return
    const ctl = new AbortController()
    load(ctl.signal).then(
      (data) => !ctl.signal.aborted && setSettled({ token, data }),
      (error: unknown) => !ctl.signal.aborted && setSettled((s) => ({ token, data: s.data, error })),
    )
    return () => ctl.abort()
    // `load` is read for the token's key only: callers pass a new closure each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])
  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  return { data: settled.data, error: settled.token === token ? settled.error : undefined, loading: load !== undefined && settled.token !== token, reload }
}
