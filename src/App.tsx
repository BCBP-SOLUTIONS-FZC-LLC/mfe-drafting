import { BrowserRouter, Navigate, Route, Routes, useInRouterContext } from 'react-router-dom'
import AppShellLayout from './layouts/AppShellLayout'
import ApproveSignPage from './pages/ApproveSignPage'
import DraftingHomePage from './pages/DraftingHomePage'
import GenerationDashboardPage from './pages/GenerationDashboardPage'
import SectionWorkspacePage from './pages/SectionWorkspacePage'
import './index.css'

export type DraftingAppProps = {
  userLabel?: string
  onLogout?: () => void
}

function DraftingRoutes({ userLabel, onLogout }: DraftingAppProps) {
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

export default function App(props: DraftingAppProps) {
  if (useInRouterContext()) {
    return <DraftingRoutes {...props} />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/t/:slug/drafting/*" element={<DraftingRoutes {...props} />} />
        <Route path="/" element={<Navigate to="/t/demo/drafting" replace />} />
        <Route path="*" element={<Navigate to="/t/demo/drafting" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
