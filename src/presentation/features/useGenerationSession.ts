import { useEffect, useState, useSyncExternalStore } from 'react'
import { GenerationSession } from '../../application/use-cases/generation'
import { useDependencies } from '../dependencies'

/** One session per mounted owner (LLM-UX-8: one stream per Section). Closing the owner aborts it. */
export function useGenerationSession(): { session: GenerationSession; state: ReturnType<GenerationSession['getState']> } {
  const { generation, artefacts, stored, telemetry } = useDependencies()
  const [session] = useState(
    () =>
      new GenerationSession(generation, {
        content: artefacts,
        // An R-2 answer has one section; its id is the ref A-9 needs (A-4 `items[0]`).
        answerRef: async (artefactId, { signal }) => (await stored.listSections(artefactId, { signal, limit: 1 })).items[0]?.sectionId,
        onFinished: telemetry.generationFinished,
      }),
  )
  const state = useSyncExternalStore(session.subscribe, session.getState)
  useEffect(() => () => session.reset(), [session])
  return { session, state }
}
