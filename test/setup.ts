import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { resetDraftingSession } from '../src/infrastructure/fixtures/draftingRepository'
import { startPlatform } from './fixtures/platform'

beforeEach(async () => {
  startPlatform()
  resetDraftingSession()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

afterEach(() => {
  cleanup()
  resetDraftingSession()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})
