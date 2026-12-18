import { beforeEach, describe, expect, it, vi } from 'vitest'

const { loadRuntimeConfig, tryGetConfig, setRuntimeConfig, initializeCore, warn } = vi.hoisted(() => ({
  loadRuntimeConfig: vi.fn(),
  tryGetConfig: vi.fn(),
  setRuntimeConfig: vi.fn(),
  initializeCore: vi.fn(),
  warn: vi.fn(),
}))

vi.mock('@bcbp-solutions-fzc-llc/frontend-sdk/config', () => ({
  loadRuntimeConfig: (...args: unknown[]) => loadRuntimeConfig(...args),
  tryGetConfig: () => tryGetConfig(),
  setRuntimeConfig: (...args: unknown[]) => setRuntimeConfig(...args),
}))

vi.mock('@bcbp-solutions-fzc-llc/frontend-sdk/core', () => ({
  initializeCore: (...args: unknown[]) => initializeCore(...args),
}))

vi.mock('@bcbp-solutions-fzc-llc/frontend-sdk/logging', () => ({
  getLogger: () => ({ warn }),
}))

import { FALLBACK_ENVIRONMENT, RUNTIME_CONFIG_TIMEOUT_MS, startStandalone } from '../../../src/infrastructure/configuration/standalone'

describe('startStandalone', () => {
  beforeEach(() => {
    loadRuntimeConfig.mockReset()
    tryGetConfig.mockReset()
    setRuntimeConfig.mockReset()
    initializeCore.mockReset()
    warn.mockReset()
  })

  it('keeps a config the page already has', async () => {
    tryGetConfig.mockReturnValue({ environment: 'staging' })
    await startStandalone()
    expect(loadRuntimeConfig).not.toHaveBeenCalled()
    expect(initializeCore).toHaveBeenCalledWith(expect.objectContaining({ environment: 'staging', serviceName: 'mfe-drafting', domain: 'portal' }))
    expect(setRuntimeConfig).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('still starts when the runtime file cannot be loaded', async () => {
    tryGetConfig.mockReturnValue(undefined)
    loadRuntimeConfig.mockRejectedValue(new Error('missing'))
    await expect(startStandalone()).resolves.toBeUndefined()
    expect(loadRuntimeConfig).toHaveBeenCalledWith({ timeoutMs: RUNTIME_CONFIG_TIMEOUT_MS })
    expect(initializeCore).toHaveBeenCalledWith(expect.objectContaining({ environment: FALLBACK_ENVIRONMENT }))
    expect(warn).toHaveBeenCalledWith('runtime config unavailable; logout returns to the page root', { error: expect.any(Error) })
  })

  it('installs a loaded config when the runtime does not already hold one', async () => {
    const loaded = { environment: 'qa' }
    tryGetConfig.mockReturnValueOnce(undefined).mockReturnValueOnce(undefined)
    loadRuntimeConfig.mockResolvedValue(loaded)
    await startStandalone()
    expect(setRuntimeConfig).toHaveBeenCalledWith(loaded)
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns and still resolves when identity setup throws', async () => {
    tryGetConfig.mockReturnValue(undefined)
    loadRuntimeConfig.mockResolvedValue({ environment: 'qa' })
    initializeCore.mockImplementation(() => {
      throw new Error('core')
    })
    await expect(startStandalone()).resolves.toBeUndefined()
    expect(setRuntimeConfig).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith('runtime config unavailable; logout returns to the page root', { error: expect.any(Error) })
  })
})
