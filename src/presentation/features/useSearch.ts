import { useCallback, useEffect, useRef, useState } from 'react'
import type { SearchRequest, SearchResult } from '../../domain/entities/search'
import { useDependencies } from '../dependencies'

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; request: SearchRequest; result: SearchResult }
  | { status: 'failed'; request: SearchRequest; error: unknown }

/** One search at a time, the latest wins, and nothing is kept between searches (R-1 is never cached). */
export function useSearch(): { state: SearchState; run: (req: SearchRequest) => void } {
  const { search, telemetry } = useDependencies()
  const [state, setState] = useState<SearchState>({ status: 'idle' })
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(
    (request: SearchRequest) => {
      controller.current?.abort()
      const mine = new AbortController()
      controller.current = mine
      setState({ status: 'loading' })
      const started = performance.now()
      const finished = (outcome: 'success' | 'error') => telemetry.screenLoadFinished({ screen: 'search', trigger: 'initial', outcome, seconds: (performance.now() - started) / 1000 })
      telemetry.span('drafting.search', () => search.run(request, { signal: mine.signal })).then(
        (result) => {
          if (mine.signal.aborted) return
          finished('success')
          setState({ status: 'done', request, result })
        },
        (error: unknown) => {
          if (mine.signal.aborted) return
          finished('error')
          setState({ status: 'failed', request, error })
        },
      )
    },
    [search, telemetry],
  )

  useEffect(() => () => controller.current?.abort(), [])
  return { state, run }
}
