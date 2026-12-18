import { useHasPermission, useReadOnly } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'

/**
 * Who may change a drafting record: anyone with `use:ai-drafting` (every role from member up, LLM spec
 * §4.3 and C-7: a preparator is a plain member, and R&G grants `generate` to every tenant role on its
 * departments' tenders; web-shell v0.7.1 grants it), and never in a read-only workspace. A UI hint only:
 * R&G authorises each call by grant level.
 */
export function useDraftingAccess(): { canWrite: boolean } {
  const canUseAi = useHasPermission('use', 'ai-drafting')
  const readOnly = useReadOnly()
  return { canWrite: canUseAi && !readOnly }
}
