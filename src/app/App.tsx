// The module the shell mounts (./App). The signed-in user and sign-out come from the platform SDK.
// Use cases are built in the composition root and injected; pages never see a repository.
import { useCallback, useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useInRouterContext } from 'react-router-dom'
import { useCurrentUser, useSignOut } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { goToSignIn } from '../infrastructure/auth/signIn'
import { DependenciesProvider, useProvidedDependencies } from '../presentation/dependencies'
import { createDependencies } from './providers/dependencies'
import { DraftingRoutes, workspaceBasename, type DraftingRoutesProps } from './routes/DraftingRoutes'
import './configuration/i18n'
import './styles/index.css'

export type DraftingAppProps = DraftingRoutesProps

export { workspaceBasename }

function WithDependencies({ children }: { children: ReactNode }) {
  const provided = useProvidedDependencies()
  const [own] = useState(createDependencies)
  return <DependenciesProvider value={provided ?? own}>{children}</DependenciesProvider>
}

export default function App(props: DraftingAppProps) {
  return (
    <WithDependencies>
      <AppRoutes {...props} />
    </WithDependencies>
  )
}

function AppRoutes({ userLabel, onLogout }: DraftingAppProps) {
  const user = useCurrentUser()
  const signOut = useSignOut()
  const sdkLogout = useCallback(() => {
    signOut().catch(goToSignIn)
  }, [signOut])
  const routed = { userLabel: userLabel ?? user?.email ?? user?.name, onLogout: onLogout ?? sdkLogout }

  if (useInRouterContext()) {
    return <DraftingRoutes {...routed} />
  }

  const basename = workspaceBasename(window.location.pathname)
  return (
    <BrowserRouter {...(basename ? { basename } : {})}>
      <Routes>
        <Route path="/drafting/*" element={<DraftingRoutes {...routed} />} />
        <Route path="*" element={<Navigate to="/drafting" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
