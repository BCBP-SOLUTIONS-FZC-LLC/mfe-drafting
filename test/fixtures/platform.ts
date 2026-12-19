import { vi } from 'vitest'
import { createTestPlatform } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'
import type { Span } from '@bcbp-solutions-fzc-llc/frontend-sdk/tracing'
import type { DraftingTelemetry } from '../../src/application/ports/telemetry'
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

/** A telemetry port for tests: every call recorded, spans run their function through. */
export function fakeTelemetry() {
  return {
    screenLoadFinished: vi.fn(),
    stepUpRequested: vi.fn(),
    stepUpFinished: vi.fn(),
    actionFinished: vi.fn(),
    generationFinished: vi.fn(),
    log: vi.fn(),
    span: vi.fn(async (_name: string, fn: (s: Span) => unknown) => fn({ setAttribute: () => undefined, recordError: () => undefined, end: () => undefined, traceId: '', spanId: '' })) as unknown as DraftingTelemetry['span'],
  }
}
