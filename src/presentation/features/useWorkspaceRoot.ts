import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import { useWorkspace } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'

/** '<workspacePathPrefix><slug>' for links into another remote, or '' outside a workspace. */
export function useWorkspaceRoot(): string {
  const workspace = useWorkspace()
  const auth = tryGetConfig()?.auth
  return auth && workspace?.slug ? `${auth.workspacePathPrefix}${workspace.slug}` : ''
}
