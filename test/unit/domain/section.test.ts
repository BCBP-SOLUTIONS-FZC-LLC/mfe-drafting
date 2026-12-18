import { describe, expect, it } from 'vitest'
import type { SectionWorkspace } from '../../../src/domain/entities/drafting'
import { alignToLatest, openCommentFeed, toSectionSummary, versionConflict } from '../../../src/domain/rules/section'
import { createSnapshot } from '../../../src/infrastructure/fixtures/snapshot'

function section(patch: Partial<SectionWorkspace> = {}): SectionWorkspace {
  const base = createSnapshot().sections[0]!
  return { ...base, ...patch }
}

describe('section rules', () => {
  it('treats an older viewing version as a conflict and aligns both versions to latest', () => {
    const older = section({ version: 12, viewingVersion: 12, latestVersion: 13 })
    expect(versionConflict(older)).toBe(true)
    expect(versionConflict(section({ viewingVersion: 13, latestVersion: 13 }))).toBe(false)
    expect(alignToLatest(older)).toMatchObject({ version: 13, viewingVersion: 13 })
  })

  it('summarises review mode and counts only open comments', () => {
    const snapshot = createSnapshot()
    expect(toSectionSummary(snapshot.sections[1]!).mode).toBe('review')
    expect(toSectionSummary(snapshot.sections[0]!).mode).toBe('draft')
    expect(toSectionSummary(section({ reviewStatus: 'decided' })).mode).toBe('draft')
    expect(openCommentFeed([section({ comments: [{ ...snapshot.sections[0]!.comments[0]!, status: 'resolved' }] })]).unreadNotifications).toBe(0)
    const feed = openCommentFeed(snapshot.sections)
    expect(feed.unreadNotifications).toBe(3)
    expect(feed.items.map((item) => item.author)).toEqual(['Sarah J.', 'Legal Review', 'Commercial'])
  })
})
