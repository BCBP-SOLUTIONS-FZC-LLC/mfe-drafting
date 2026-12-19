import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { resetDraftingSession } from '../src/infrastructure/fixtures/draftingRepository'
import { startPlatform } from './fixtures/platform'

// A file under `@vitest-environment node` (the source scans in test/unit) has no DOM.
const dom = typeof window !== 'undefined'

beforeEach(async () => {
  if (!dom) return
  startPlatform()
  resetDraftingSession()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

afterEach(() => {
  if (!dom) return
  cleanup()
  resetDraftingSession()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})
