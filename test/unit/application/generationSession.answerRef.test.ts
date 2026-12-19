import { describe, expect, it, vi } from 'vitest'
import type { GenerationStream, StreamEvent } from '../../../src/application/ports/generationStream'
import { GenerationSession } from '../../../src/application/use-cases/generation'
import type { VerdictFrame } from '../../../src/domain/entities/generation'

const verdict: VerdictFrame = {
  artefactId: 'a1', generationId: 'g1', sectionVersionNo: 4, replay: true, citations: [],
  groundedness: { supported: 0, unsupported: 0, miscited: 0, gaps: 0, tiersRun: [] },
  completeness: { verdict: 'complete', missedItems: [] }, evidenceTier: 'SUPPORTED',
  eligibility: { clamped: false }, degradationMarkers: [],
}
const port: GenerationStream = {
  answer: async () => (async function* (): AsyncGenerator<StreamEvent> { yield { kind: 'verdict', frame: verdict } })(),
  draft: async () => (async function* (): AsyncGenerator<StreamEvent> {})(),
  regenerateSection: async () => (async function* (): AsyncGenerator<StreamEvent> {})(),
  resolveFactConflict: async () => ({ proceeds: true, flaggedSectionIds: [] }),
}
const ANSWER = { kind: 'answer', body: { question: 'q', scope: { collectionTypes: ['tenant'] }, requestedMode: 'assistance' } } as const

describe('a replayed R-2 answer', () => {
  it('reads its text with A-9 under the section id A-4 names', async () => {
    const read = vi.fn().mockResolvedValue('Stored answer')
    const answerRef = vi.fn().mockResolvedValue('sec-1')
    const s = new GenerationSession(port, { content: { read }, answerRef })
    await s.start(ANSWER)
    expect(answerRef).toHaveBeenCalledWith('a1', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(read).toHaveBeenCalledWith('a1', 'sec-1', 4, expect.anything())
    expect(s.getState()).toMatchObject({ status: 'verified', text: 'Stored answer', textState: 'ready' })
  })

  it('says the text is unavailable when A-4 names no section, or fails', async () => {
    const read = vi.fn()
    const none = new GenerationSession(port, { content: { read }, answerRef: async () => undefined })
    await none.start(ANSWER)
    expect(none.getState()).toMatchObject({ status: 'verified', text: '', textState: 'unavailable' })
    expect(read).not.toHaveBeenCalled()
    const failing = new GenerationSession(port, { content: { read }, answerRef: () => Promise.reject(new Error('down')) })
    await failing.start(ANSWER)
    expect(failing.getState()).toMatchObject({ textState: 'unavailable' })
  })

  it('stays unavailable without an answerRef', async () => {
    const s = new GenerationSession(port, { content: { read: async () => 'x' } })
    await s.start(ANSWER)
    expect(s.getState()).toMatchObject({ textState: 'unavailable' })
  })
})
