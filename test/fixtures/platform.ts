import { createTestPlatform } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import { registerMessages } from '../../src/app/configuration/i18n'

type Grant = `${string}:${string}`

/** The grants every member has in web-shell (v0.7.1) that drafting writes require. */
export const EDITOR: readonly Grant[] = ['read:tender', 'read:members', 'use:ai-drafting']

/** A fresh SDK runtime with drafting's catalogs and editor grants. */
export function startPlatform(o: Parameters<typeof createTestPlatform>[0] = {}) {
  const platform = createTestPlatform({ permissions: EDITOR, ...o })
  registerMessages()
  return platform
}
