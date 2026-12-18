import { useHasPermission, useReadOnly } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'

/**
 * Who may change a drafting record: anyone with `use:ai-drafting` (every role from member up, LLM spec
 * §4.3 and C-7: a preparator is a plain member, and R&G grants `generate` to every tenant role on its
 * departments' tenders), and never in a read-only workspace.
 *
 * TRANSITIONAL: web-shell does not grant `use:ai-drafting` yet, so `update:tender` (tender_admin and
 * tenant_admin) still counts. Remove that fallback once the shell ships the grant, or members stay
 * blocked only until then and tender admins keep working. These are UI hints; the API authorises the request.
 */
export function useDraftingAccess(): { canWrite: boolean } {
  const canUseAi = useHasPermission('use', 'ai-drafting')
  const legacyUpdate = useHasPermission('update', 'tender')
  const readOnly = useReadOnly()
  return { canWrite: (canUseAi || legacyUpdate) && !readOnly }
}
