import { useEffect, useState } from 'react'
import type { DraftingScreen } from '../../application/ports/telemetry'
import { useDependencies } from '../dependencies'
import { useLoadable, type Loadable } from './useLoadable'

function useRevision(): number {
  const { session } = useDependencies()
  const [revision, setRevision] = useState(0)
  useEffect(() => session.subscribe(() => setRevision((value) => value + 1)), [session])
  return revision
}

/** The session is synchronous, so the page reads the use case's current value. useApi still times the first read. */
function useLive<T>(screen: DraftingScreen, load: (signal: AbortSignal) => Promise<T>, current: () => T, deps: unknown[]): Loadable<T> {
  const { telemetry } = useDependencies()
  const revision = useRevision()
  const loaded = useLoadable(screen, load, deps, telemetry)
  void revision
  return { data: current(), failed: loaded.failed, retry: loaded.retry }
}

export function useDraftingInfo() {
  const { useCases } = useDependencies()
  return useLive('info', (signal) => useCases.getInfo.execute({ signal }), () => useCases.getInfo.current(), []).data
}

export function useSectionList() {
  const { useCases } = useDependencies()
  return useLive('sections', (signal) => useCases.listSections.execute({ signal }), () => useCases.listSections.current(), [])
}

export function useSection(sectionId: string) {
  const { useCases } = useDependencies()
  return useLive(
    'section',
    (signal) => useCases.getSection.execute(sectionId, { signal }),
    () => useCases.getSection.current(sectionId),
    [sectionId],
  )
}

/** The Section by Tender's own identifiers: the route `tenders/:tenderId/sections/:sectionRef`. */
export function useSectionByRef(tenderId: string, sectionRef: string) {
  const { useCases } = useDependencies()
  return useLive(
    'section',
    (signal) => useCases.getSection.byRef(tenderId, sectionRef, { signal }),
    () => useCases.getSection.currentByRef(tenderId, sectionRef),
    [tenderId, sectionRef],
  )
}

export function useGeneration(jobId: string) {
  const { useCases } = useDependencies()
  return useLive('generation', (signal) => useCases.getJob.execute(jobId, { signal }), () => useCases.getJob.current(jobId), [jobId])
}

export function useJobs() {
  const { useCases } = useDependencies()
  return useLive('generation', (signal) => useCases.listJobs.execute({ signal }), () => useCases.listJobs.current(), [])
}

export function useApproval(deliverableId: string) {
  const { useCases } = useDependencies()
  return useLive(
    'approval',
    (signal) => useCases.getApproval.execute(deliverableId, { signal }),
    () => useCases.getApproval.current(deliverableId),
    [deliverableId],
  )
}
