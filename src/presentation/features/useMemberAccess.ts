import { useHasPermission, useReadOnly } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'

/**
 * What the user may do in User management, as IAM allows it: any active member views the list
 * (`read:members`); tenant_admin and tenant_owner manage it (`manage:members`). Manage implies view.
 * A read-only tenant gets no actions. UI hints only: the members API authorises every call.
 */
export function useMemberAccess(): { canView: boolean; canManage: boolean } {
  const canRead = useHasPermission('read', 'members')
  const mayManage = useHasPermission('manage', 'members')
  const readOnly = useReadOnly()
  return { canView: canRead || mayManage, canManage: mayManage && !readOnly }
}
