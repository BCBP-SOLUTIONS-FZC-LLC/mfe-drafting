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
import type { ArtefactContent } from '../../application/ports/artefactContent'
import type { Artefacts } from '../../application/ports/artefacts'
import { ArtefactReader } from '../../application/use-cases/artefacts'
import { httpArtefacts } from '../../infrastructure/api/artefacts.http'
import { fixtureArtefacts } from '../../infrastructure/fixtures/artefacts'
import type { Users } from '../../application/ports/users'
import { UserNames } from '../../application/use-cases/userNames'
import { httpUsers } from '../../infrastructure/api/users.http'
import { fixtureUsers } from '../../infrastructure/fixtures/users'
import type { RetrievalSets } from '../../application/ports/retrievalSets'
import { RetrievalSetCache } from '../../application/use-cases/retrievalSets'
import { httpRetrievalSets } from '../../infrastructure/api/retrievalSets.http'
import { fixtureRetrievalSets } from '../../infrastructure/fixtures/retrievalSets'
import type { Search } from '../../application/ports/search'
import { httpSearch } from '../../infrastructure/api/search.http'
import { fixtureSearch } from '../../infrastructure/fixtures/search'
import type { OutlineCatalogue, RunEvents, Runs } from '../../application/ports/runs'
import { httpRunEvents } from '../../infrastructure/api/runEvents.http'
import { httpRuns } from '../../infrastructure/api/runs.http'
import { switchedRunEvents } from '../../infrastructure/fixtures/runEvents'
import { fixtureOutlineCatalogue, fixtureRuns } from '../../infrastructure/fixtures/runs'
import type { GenerationStream } from '../../application/ports/generationStream'
import { noSectionEvents, type SectionEvents } from '../../application/ports/sectionEvents'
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
  /** A-1 to A-4 and A-9 (stored artefacts and section text): R&G when `drafting.ai.live` is on, the fixture otherwise. */
  artefactReads: Artefacts
  /** IAM users:batch for display names: IAM when `drafting.ai.live` is on, the fixture otherwise. */
  users: Users
  /** R-5: the sources behind a verdict, from R&G when `drafting.ai.live` is on, the fixture otherwise. */
  retrievalSets: RetrievalSets
  /** R-1: search, never cached. R&G when `drafting.ai.live` is on, the fixture otherwise. */
  search: Search
  /** Gateway events about new versions of a Section (workspace "A newer AI version exists"): a no-op until the run slice wires them. */
  sectionEvents: SectionEvents
  /** W-2 to W-7 and A-5 (a long-form run): R&G when `drafting.ai.live` is on, the fixture otherwise. */
  runs: Runs
  /** The Workflow Stream Gateway for a run: only when `drafting.ai.live` AND `drafting.run.events` are on (the forwarder is off today). */
  runEvents: RunEvents
  /** Tender's section-type labels and Deliverable skeleton for the outline editor: a fixture until Tender has an API. */
  outlineCatalogue: OutlineCatalogue
}

/** Platform runtime flag, off unless an environment turns it on once R&G is deployed with a Model Gateway. */
const aiLive = () => getFlag('drafting.ai.live', false)
let liveApi: ReturnType<typeof createApiClient> | undefined
const liveClient = () => (liveApi ??= createApiClient({ mfe: 'drafting' }))

/** Second flag for the live run events; off until Platform's forwarder routes R&G's events to the gateway (LLM-FE-Q14). */
const runEventsOn = () => aiLive() && getFlag('drafting.run.events', false)

const pickArtefacts = (): Artefacts => (aiLive() ? httpArtefacts(liveClient()) : fixtureArtefacts())

/** One fixture instance per composition (its runs change when acted on); the live adapter is built on use. */
function switchedRuns(): Runs {
  const fixture = fixtureRuns()
  const pick = () => (aiLive() ? httpRuns(liveClient()) : fixture)
  return {
    get: (...a) => pick().get(...a),
    cancel: (...a) => pick().cancel(...a),
    resume: (...a) => pick().resume(...a),
    approveOutline: (...a) => pick().approveOutline(...a),
    reviseOutline: (...a) => pick().reviseOutline(...a),
    regenerateDocument: (...a) => pick().regenerateDocument(...a),
  }
}

export function defaultInfrastructure(): Infrastructure {
  return {
    drafting: draftingSession(),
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
    artefactReads: {
      get: (...a) => pickArtefacts().get(...a),
      listVersions: (...a) => pickArtefacts().listVersions(...a),
      getVersion: (...a) => pickArtefacts().getVersion(...a),
      listSections: (...a) => pickArtefacts().listSections(...a),
      readSection: (...a) => pickArtefacts().readSection(...a),
    },
    users: { batch: (...a) => (aiLive() ? httpUsers(liveClient()) : fixtureUsers()).batch(...a) },
    retrievalSets: { get: (id, o) => (aiLive() ? httpRetrievalSets(liveClient()) : fixtureRetrievalSets()).get(id, o) },
    search: { run: (req, o) => (aiLive() ? httpSearch(liveClient()) : fixtureSearch()).run(req, o) },
    sectionEvents: noSectionEvents,
    runs: switchedRuns(),
    runEvents: switchedRunEvents(() => httpRunEvents(liveClient()), runEventsOn),
    outlineCatalogue: fixtureOutlineCatalogue(),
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
    stored: new ArtefactReader(infra.artefactReads),
    userNames: new UserNames(infra.users),
    sources: new RetrievalSetCache(infra.retrievalSets),
    search: infra.search,
    session: infra.drafting,
    sectionEvents: infra.sectionEvents,
    runs: infra.runs,
    runEvents: infra.runEvents,
    outlineCatalogue: infra.outlineCatalogue,
  }
}
