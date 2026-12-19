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
  const { search } = useDependencies()
  const [state, setState] = useState<SearchState>({ status: 'idle' })
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(
    (request: SearchRequest) => {
      controller.current?.abort()
      const mine = new AbortController()
      controller.current = mine
      setState({ status: 'loading' })
      search.run(request, { signal: mine.signal }).then(
        (result) => !mine.signal.aborted && setState({ status: 'done', request, result }),
        (error: unknown) => !mine.signal.aborted && setState({ status: 'failed', request, error }),
      )
    },
    [search],
  )

  useEffect(() => () => controller.current?.abort(), [])
  return { state, run }
}
