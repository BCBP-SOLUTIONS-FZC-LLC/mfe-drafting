import { describe, expect, it } from 'vitest'
import { RunEventGate } from '../../../src/application/use-cases/runEvents'

const gate = () => new RunEventGate({ generationId: 'g-1', artefactId: 'a-1' })

describe('RunEventGate', () => {
  it('passes an event of this run and drops one of another run', () => {
    const g = gate()
    expect(g.accept({ type: 'GenerationStarted', generationId: 'g-1', artefactId: 'a-1' })).toBe(true)
    expect(g.accept({ type: 'GenerationStarted', generationId: 'g-2', artefactId: 'a-1' })).toBe(false)
  })

  it('matches an event with no generation id on its artefact', () => {
    const g = gate()
    expect(g.accept({ type: 'OutlineReady', artefactId: 'a-1' })).toBe(true)
    expect(g.accept({ type: 'SectionCompleted', artefactId: 'a-2' })).toBe(false)
    expect(g.accept({ type: 'SectionCompleted' })).toBe(false)
  })

  it('drops a GenerationProgressed that is not above the last applied progress_seq', () => {
    const g = gate()
    const p = (progressSeq?: number) => g.accept({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq })
    expect(p(3)).toBe(true)
    expect(p(3)).toBe(false)
    expect(p(2)).toBe(false)
    expect(p(4)).toBe(true)
    // Without a sequence there is nothing to order by: it is still a hint to read W-2.
    expect(p(undefined)).toBe(true)
  })

  it('does not apply another run\'s sequence', () => {
    const g = gate()
    g.accept({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq: 9 })
    expect(g.accept({ type: 'GenerationProgressed', generationId: 'g-2', progressSeq: 10 })).toBe(false)
    expect(g.accept({ type: 'GenerationProgressed', generationId: 'g-1', progressSeq: 10 })).toBe(true)
  })

  it('treats ArtefactRegenerated and GenerationCompleted for one artefact_version_id as one event', () => {
    const g = gate()
    expect(g.accept({ type: 'ArtefactRegenerated', artefactId: 'a-1', artefactVersionId: 'v-1' })).toBe(true)
    expect(g.accept({ type: 'GenerationCompleted', generationId: 'g-1', artefactId: 'a-1', artefactVersionId: 'v-1' })).toBe(false)
    expect(g.accept({ type: 'GenerationCompleted', generationId: 'g-1', artefactId: 'a-1', artefactVersionId: 'v-2' })).toBe(true)
    expect(g.accept({ type: 'ArtefactRegenerated', artefactId: 'a-1', artefactVersionId: 'v-2' })).toBe(false)
  })

  it('passes a completion that names no version', () => {
    const g = gate()
    expect(g.accept({ type: 'GenerationCompleted', generationId: 'g-1' })).toBe(true)
    expect(g.accept({ type: 'GenerationCompleted', generationId: 'g-1' })).toBe(true)
  })
})
