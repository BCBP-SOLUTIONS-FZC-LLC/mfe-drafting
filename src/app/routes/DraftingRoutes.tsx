import { Route, Routes } from 'react-router-dom'
import { slugFromPath } from '@bcbp-solutions-fzc-llc/frontend-sdk/auth'
import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import AppShellLayout from '../layouts/AppShellLayout'
import ApproveSignPage from '../../presentation/pages/ApproveSignPage'
import DraftingHomePage from '../../presentation/pages/DraftingHomePage'
import GenerationDashboardPage from '../../presentation/pages/GenerationDashboardPage'
import SectionWorkspacePage from '../../presentation/pages/SectionWorkspacePage'

export type DraftingRoutesProps = {
  userLabel?: string
  onLogout?: () => void
}

export function DraftingRoutes({ userLabel, onLogout }: DraftingRoutesProps) {
  return (
    <Routes>
      <Route element={<AppShellLayout userLabel={userLabel} onLogout={onLogout} />}>
        <Route index element={<DraftingHomePage />} />
        <Route path="sections/:sectionId" element={<SectionWorkspacePage />} />
        <Route path="approve/:deliverableId" element={<ApproveSignPage />} />
        <Route path="generate/:jobId" element={<GenerationDashboardPage />} />
      </Route>
    </Routes>
  )
}

/** The shell's router basename for `pathname`: '<workspacePathPrefix><slug>', or '' outside a workspace. */
export function workspaceBasename(pathname: string): string {
  const auth = tryGetConfig()?.auth
  const slug = auth && slugFromPath(pathname, auth)
  return slug ? `${auth.workspacePathPrefix}${slug}` : ''
}
