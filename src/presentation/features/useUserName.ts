import { useEffect, useState } from 'react'
import { useDependencies } from '../dependencies'

/**
 * Display names for ids (`created_by`, `principal_id`). Returns a lookup that is empty for an id until IAM answers,
 * and stays empty for one IAM does not know; the caller shows a neutral label, never the id (LLM-UX-13).
 */
export function useUserNames(ids: readonly (string | undefined)[]): (id: string | undefined) => string | undefined {
  const { userNames } = useDependencies()
  const [, bump] = useState(0)
  const key = [...new Set(ids.filter(Boolean))].sort().join(',')
  useEffect(() => {
    const ctl = new AbortController()
    void userNames.load(key ? key.split(',') : [], ctl.signal).then((learned) => {
      if (learned && !ctl.signal.aborted) bump((n) => n + 1)
    })
    return () => ctl.abort()
  }, [userNames, key])
  return (id) => userNames.nameOf(id)
}
