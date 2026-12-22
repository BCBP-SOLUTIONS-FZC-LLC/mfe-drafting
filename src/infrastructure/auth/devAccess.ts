import { roleMapAuthorizer, setAuthorizer, setAuthzSubject } from '@bcbp-solutions-fzc-llc/frontend-sdk/authz'

const DEV_ROLE = 'member'

/**
 * Local development only: lets the standalone page write when its URL has `?canWrite=1`. There is no
 * shell or sign-in there, so nothing grants `use:ai-drafting`. main.tsx calls this under
 * `import.meta.env.DEV`, so no build carries it. A UI hint only, like every permission check.
 */
export function grantDevWriteAccess(search: string): void {
  if (new URLSearchParams(search).get('canWrite') !== '1') return
  setAuthorizer(roleMapAuthorizer({ [DEV_ROLE]: ['use:ai-drafting'] }))
  setAuthzSubject({ roles: [DEV_ROLE] })
}
