import { useHasPermission, useReadOnly } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'

/**
 * Who may change a drafting record. The shell grants `update:tender` to tender_admin and tenant_admin
 * (web-shell permissions.ts). Members with only `read:tender` can open the screens. A read-only tenant
 * gets no writes. These are UI hints; a drafting API would authorise the request itself.
 */
export function useDraftingAccess(): { canWrite: boolean } {
  const canUpdate = useHasPermission('update', 'tender')
  const readOnly = useReadOnly()
  return { canWrite: canUpdate && !readOnly }
}
