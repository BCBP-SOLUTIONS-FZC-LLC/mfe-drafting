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
import type { DraftingRepository } from '../../domain/repositories'
import { draftingSession } from '../../infrastructure/fixtures/draftingRepository'
import { metricsTelemetry } from '../../infrastructure/telemetry/metrics'
import type { Dependencies } from '../../presentation/dependencies'

export type Infrastructure = {
  drafting: DraftingRepository
  telemetry: DraftingTelemetry
}

export function defaultInfrastructure(): Infrastructure {
  return { drafting: draftingSession(), telemetry: metricsTelemetry }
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
    session: infra.drafting,
  }
}
