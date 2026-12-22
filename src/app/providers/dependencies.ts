import type { DraftingTelemetry } from '../../application/ports/telemetry'
import {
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
} from '../../application/use-cases/drafting'
import { getFlag } from '@bcbp-solutions-fzc-llc/frontend-sdk/flags'
import { createApiClient } from '@bcbp-solutions-fzc-llc/frontend-sdk/http'
import type { DocumentFiles } from '../../application/ports/documentFiles'
import { docxFiles } from '../../infrastructure/files/docx'
import type { ArtefactContent } from '../../application/ports/artefactContent'
import type { RetrievalSets } from '../../application/ports/retrievalSets'
import { RetrievalSetCache } from '../../application/use-cases/retrievalSets'
import { httpRetrievalSets } from '../../infrastructure/api/retrievalSets.http'
import { fixtureRetrievalSets } from '../../infrastructure/fixtures/retrievalSets'
import type { GenerationStream } from '../../application/ports/generationStream'
import type { DraftingRepository } from '../../domain/repositories'
import { httpArtefactContent, httpGenerationStream } from '../../infrastructure/api/generationStream.http'
import {
  defaultScenario,
  fixtureArtefactContent,
  fixtureGenerationStream,
  switchedArtefactContent,
  switchedGenerationStream,
} from '../../infrastructure/fixtures/generationStream'
import { draftingSession } from '../../infrastructure/fixtures/draftingRepository'
import { metricsTelemetry } from '../../infrastructure/telemetry/metrics'
import type { Dependencies } from '../../presentation/dependencies'

export type Infrastructure = {
  drafting: DraftingRepository
  telemetry: DraftingTelemetry
  /** The AI streams: R&G when the runtime flag `drafting.ai.live` is on, the fixture otherwise. */
  generation: GenerationStream
  artefacts: ArtefactContent
  /** R-5: the sources behind a verdict, from R&G when `drafting.ai.live` is on, the fixture otherwise. */
  retrievalSets: RetrievalSets
  documents: DocumentFiles
}

/** Platform runtime flag, off unless an environment turns it on once R&G is deployed with a Model Gateway. */
const aiLive = () => getFlag('drafting.ai.live', false)
let liveApi: ReturnType<typeof createApiClient> | undefined
const liveClient = () => (liveApi ??= createApiClient({ mfe: 'drafting' }))

export function defaultInfrastructure(): Infrastructure {
  return {
    drafting: draftingSession(),
    documents: docxFiles,
    telemetry: metricsTelemetry,
    generation: switchedGenerationStream(
      () => httpGenerationStream(liveClient()),
      fixtureGenerationStream({ scenario: defaultScenario }),
      aiLive,
    ),
    artefacts: switchedArtefactContent(
      () => httpArtefactContent(liveClient()),
      fixtureArtefactContent(),
      aiLive,
    ),
    retrievalSets: { get: (id, o) => (aiLive() ? httpRetrievalSets(liveClient()) : fixtureRetrievalSets()).get(id, o) },
  }
}

export function createDependencies(overrides: Partial<Infrastructure> = {}): Dependencies {
  const infra = { ...defaultInfrastructure(), ...overrides }
  return {
    useCases: {
      listSections: new ListSectionsUseCase(infra.drafting),
      getSection: new GetSectionUseCase(infra.drafting),
      listJobs: new ListJobsUseCase(infra.drafting),
      getJob: new GetJobUseCase(infra.drafting),
      getApproval: new GetApprovalUseCase(infra.drafting),
      getInfo: new GetDraftingInfoUseCase(infra.drafting),
      saveSection: new SaveSectionUseCase(infra.drafting),
      changeSection: new ChangeSectionUseCase(infra.drafting),
      approveOutline: new ApproveOutlineUseCase(infra.drafting),
      signApproval: new SignApprovalUseCase(infra.drafting),
    },
    telemetry: infra.telemetry,
    generation: infra.generation,
    artefacts: infra.artefacts,
    sources: new RetrievalSetCache(infra.retrievalSets),
    documents: infra.documents,
    session: infra.drafting,
  }
}
