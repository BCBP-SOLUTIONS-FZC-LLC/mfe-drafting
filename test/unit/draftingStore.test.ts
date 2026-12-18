import { describe, expect, it } from 'vitest'
import { draftingSession } from '../../src/infrastructure/fixtures/draftingRepository'

describe('drafting session store', () => {
  const session = () => draftingSession()

  it('keeps a distinct heading per section and rejects unknown ids', () => {
    expect(session().currentSection('sec-exec')?.heading).toBe('What this proposal delivers')
    expect(session().currentSection('sec-risk')?.heading).toBe('How we treat delivery risk')
    expect(session().currentSection('sec-methodology')?.heading).toBe('Our implementation approach')
    expect(session().currentSection('missing')).toBeNull()
    expect(session().currentJob('missing')).toBeNull()
    expect(session().currentApproval('missing')).toBeNull()
    expect(session().currentJob('gen-tech-1')?.status).toBe('awaiting_outline_approval')
    expect(session().currentJob('gen-quota')?.status).toBe('suspended')
  })

  it('refuses to save an older version, then saves after discard', () => {
    expect(session().saveSection('sec-methodology')).toBe('conflict')
    expect(session().currentSection('sec-methodology')?.version).toBe(12)
    session().discardSection('sec-methodology')
    expect(session().currentSection('sec-methodology')?.viewingVersion).toBe(13)
    expect(session().saveSection('sec-methodology')).toBe('saved')
  })

  it('updates comments, claims, paragraphs, outline approval and signature', () => {
    const before = session().currentInfo().unreadNotifications
    session().resolveComment('sec-methodology', 'c-1')
    expect(session().currentInfo().unreadNotifications).toBe(before - 1)
    session().acceptClaim('sec-methodology', 'uc-1')
    expect(session().currentSection('sec-methodology')?.unsupportedClaims[0]?.disposition).toBe('accepted')
    session().insertParagraph('sec-exec', 'Added from Ask AI.', { artefactId: 'a1', artefactVersionId: 'av-1' })
    expect(session().currentSection('sec-exec')?.paragraphs).toContain('Added from Ask AI.')
    expect(session().currentSection('sec-exec')?.aiProvenance).toEqual({ artefactId: 'a1', artefactVersionId: 'av-1' })
    session().replaceBody('sec-exec', 'First.\n\nSecond.', { artefactId: 'a2' })
    expect(session().currentSection('sec-exec')?.paragraphs).toEqual(['First.', 'Second.'])
    expect(session().currentSection('sec-exec')?.aiProvenance).toEqual({ artefactId: 'a2' })
    session().replaceBody('sec-exec', '   ')
    expect(session().currentSection('sec-exec')?.paragraphs).toEqual(['   '])
    expect(session().approveOutline('gen-tech-1')?.status).toBe('generating')
    expect(session().currentJob('gen-tech-1')?.outline).toMatchObject({ state: 'approved', version: 1 })
    expect(session().signApproval('apr-tech-1')?.signed).toBe(true)
    expect(session().saveSection('missing')).toBe('missing')
  })
})
