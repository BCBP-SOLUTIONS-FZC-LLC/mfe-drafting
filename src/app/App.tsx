// The module the shell mounts (./App). The shell draws the frame, the user menu and sign-out.
// Use cases are built in the composition root and injected; pages never see a repository.
import { isProblemError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useInRouterContext } from 'react-router-dom'
import { DependenciesProvider, useProvidedDependencies } from '../presentation/dependencies'
import { createDependencies } from './providers/dependencies'
import { DraftingRoutes, workspaceBasename } from './routes/DraftingRoutes'
import './configuration/i18n'
import './styles/index.css'

export { workspaceBasename }

/**
 * Server state (constitution: TanStack Query). The SDK's ApiClient already retries transient statuses, so the client adds at most one more attempt; pages refetch on focus
 * themselves (useRefetchOnFocus), so the client adds neither; a read is stale at once, as the hooks it replaced were.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // One retry for a fault that may pass (a network error or a 5xx), never for an answer (a 4xx).
        retry: (count, error) => count < 1 && !(isProblemError(error) && error.status >= 400 && error.status < 500),
        retryDelay: 500,
        refetchOnWindowFocus: false,
      },
    },
  })
}

function WithDependencies({ children }: { children: ReactNode }) {
  const provided = useProvidedDependencies()
  const [own] = useState(createDependencies)
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <DependenciesProvider value={provided ?? own}>{children}</DependenciesProvider>
    </QueryClientProvider>
  )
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
