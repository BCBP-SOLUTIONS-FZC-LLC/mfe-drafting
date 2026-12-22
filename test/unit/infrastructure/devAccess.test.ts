import { hasPermission } from '@bcbp-solutions-fzc-llc/frontend-sdk/authz'
import { describe, expect, it } from 'vitest'
import { grantDevWriteAccess } from '../../../src/infrastructure/auth/devAccess'
import { startPlatform } from '../../fixtures/platform'

describe('dev write access', () => {
  it('grants use:ai-drafting, and nothing else, with ?canWrite=1', () => {
    startPlatform({ permissions: [] })
    grantDevWriteAccess('?mode=draft&canWrite=1')
    expect(hasPermission('use', 'ai-drafting')).toBe(true)
    expect(hasPermission('update', 'tender')).toBe(false)
  })

  it('grants nothing without it', () => {
    startPlatform({ permissions: [] })
    grantDevWriteAccess('?mode=draft&canWrite=0')
    expect(hasPermission('use', 'ai-drafting')).toBe(false)
  })
})
