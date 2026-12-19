import { createContext, useContext, type ReactNode } from 'react'
import type { ArtefactContent } from '../application/ports/artefactContent'
import type { GenerationStream } from '../application/ports/generationStream'
import type { SectionEvents } from '../application/ports/sectionEvents'
import type { ArtefactReader } from '../application/use-cases/artefacts'
import type { UserNames } from '../application/use-cases/userNames'
import type { RetrievalSetCache } from '../application/use-cases/retrievalSets'
import type { Search } from '../application/ports/search'
import type { OutlineCatalogue, RunEvents, Runs } from '../application/ports/runs'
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
  /** A-1 to A-4 and A-9, with A-3 and A-9 kept for the session (immutable). */
  stored: ArtefactReader
  /** Display names for user ids (IAM users:batch), kept for the session. */
  userNames: UserNames
  /** R-5 sets, kept for the session. */
  sources: RetrievalSetCache
  /** R-1 search. Never cached. */
  search: Search
  session: DraftingSession
  /** Gateway events about new versions of a Section. */
  sectionEvents: SectionEvents
  /** W-2 to W-7 and A-5: a long-form generation run. */
  runs: Runs
  /** Gateway events for a run; an enhancement, polling is the baseline. */
  runEvents: RunEvents
  /** Tender's section-type labels and Deliverable skeleton (fixture until Tender has an API). */
  outlineCatalogue: OutlineCatalogue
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
