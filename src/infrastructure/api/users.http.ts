import type { ApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import type { Users } from '../../application/ports/users'

/**
 * The SDK reads any `:name` as a path parameter, so `/users:batch` needs the literal `:batch` passed as one. It is sent
 * as `/api/v1/users%3Abatch`, which a server that decodes the path before routing (Gin does) serves. The same
 * workaround as mfe-admin's user profile adapter (LLD §15 #18); drop it when the SDK parses only segment-initial `:name`.
 */
const BATCH_PARAMS = { batch: ':batch' } as const

type Wire = { users?: { id?: string; display_name?: string; username?: string }[]; missing?: string[] }

/** IAM `POST /users:batch`. The name is `display_name`, else `username`; a profile with neither is left out. */
export function httpUsers(api: ApiClient): Users {
  return {
    async batch(ids, o) {
      const res = await api.post<Wire>('/v1/users:batch', { params: BATCH_PARAMS, body: { ids }, signal: o.signal })
      const users: Record<string, string> = {}
      for (const u of res.data.users ?? []) {
        const name = u.display_name || u.username
        if (u.id && name) users[u.id] = name
      }
      return { users, missing: res.data.missing ?? [] }
    },
  }
}
