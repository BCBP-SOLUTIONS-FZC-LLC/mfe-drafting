import type { DocumentFiles } from '../application/ports/documentFiles'
import { createContext, useContext, type ReactNode } from 'react'
import type { ArtefactContent } from '../application/ports/artefactContent'
import type { GenerationStream } from '../application/ports/generationStream'
import type { RetrievalSetCache } from '../application/use-cases/retrievalSets'
import type { DraftingTelemetry } from '../application/ports/telemetry'
import type {
  ApproveOutlineUseCase,
  ChangeSectionUseCase,
  GetApprovalUseCase,
  GetDraftingInfoUseCase,
  GetJobUseCase,
  GetSectionUseCase,
  ListJobsUseCase,
  ListSectionsUseCase,
  SaveSectionUseCase,
  SignApprovalUseCase,
} from '../application/use-cases/drafting'

export type UseCases = {
  listSections: ListSectionsUseCase
  getSection: GetSectionUseCase
  listJobs: ListJobsUseCase
  getJob: GetJobUseCase
  getApproval: GetApprovalUseCase
  getInfo: GetDraftingInfoUseCase
  saveSection: SaveSectionUseCase
  changeSection: ChangeSectionUseCase
  approveOutline: ApproveOutlineUseCase
  signApproval: SignApprovalUseCase
}

export type DraftingSession = {
  subscribe(listener: () => void): () => void
}

export type Dependencies = {
  useCases: UseCases
  telemetry: DraftingTelemetry
  generation: GenerationStream
  artefacts: ArtefactContent
  /** R-5 sets, kept for the session. */
  sources: RetrievalSetCache
  documents: DocumentFiles
  session: DraftingSession
}

const DependenciesContext = createContext<Dependencies | null>(null)

export function DependenciesProvider({ value, children }: { value: Dependencies; children: ReactNode }) {
  return <DependenciesContext.Provider value={value}>{children}</DependenciesContext.Provider>
}

export function useProvidedDependencies(): Dependencies | null {
  return useContext(DependenciesContext)
}

export function useDependencies(): Dependencies {
  const deps = useContext(DependenciesContext)
  if (!deps) throw new Error('useDependencies: render inside DependenciesProvider (src/app/App.tsx provides it)')
  return deps
}
