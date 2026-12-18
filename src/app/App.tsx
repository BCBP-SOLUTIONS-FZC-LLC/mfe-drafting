// The module the shell mounts (./App). The shell draws the frame, the user menu and sign-out.
// Use cases are built in the composition root and injected; pages never see a repository.
import { useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useInRouterContext } from 'react-router-dom'
import { DependenciesProvider, useProvidedDependencies } from '../presentation/dependencies'
import { createDependencies } from './providers/dependencies'
import { DraftingRoutes, workspaceBasename } from './routes/DraftingRoutes'
import './configuration/i18n'
import './styles/index.css'

export { workspaceBasename }

function WithDependencies({ children }: { children: ReactNode }) {
  const provided = useProvidedDependencies()
  const [own] = useState(createDependencies)
  return <DependenciesProvider value={provided ?? own}>{children}</DependenciesProvider>
}

export default function App() {
  return (
    <WithDependencies>
      <AppRoutes />
    </WithDependencies>
  )
}

function AppRoutes() {
  if (useInRouterContext()) {
    return <DraftingRoutes />
  }

  const basename = workspaceBasename(window.location.pathname)
  return (
    <BrowserRouter {...(basename ? { basename } : {})}>
      <Routes>
        <Route path="/drafting/*" element={<DraftingRoutes />} />
        <Route path="*" element={<Navigate to="/drafting" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
