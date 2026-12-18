import { useEffect, useState, useSyncExternalStore } from 'react'
import { GenerationSession } from '../../application/use-cases/generation'
import { useDependencies } from '../dependencies'

/** One session per mounted owner (LLM-UX-8: one stream per Section). Closing the owner aborts it. */
export function useGenerationSession(): { session: GenerationSession; state: ReturnType<GenerationSession['getState']> } {
  const { generation, artefacts, telemetry } = useDependencies()
  const [session] = useState(
    () => new GenerationSession(generation, { content: artefacts, onFinished: telemetry.generationFinished }),
  )
  const state = useSyncExternalStore(session.subscribe, session.getState)
  useEffect(() => () => session.reset(), [session])
  return { session, state }
}
