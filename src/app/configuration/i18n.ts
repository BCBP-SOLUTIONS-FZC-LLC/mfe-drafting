// This remote's message namespace for the SDK's i18n (`useT(APP_ID)`). English is the only catalog
// so far; t() falls back to it, then to the key, for any other locale the shell negotiates.
import { registerNamespace } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { APP_ID } from '../../shared/constants/app'
import base from './locales/en.json'
import ask from './locales/en.ask.json'
import run from './locales/en.run.json'
import versions from './locales/en.versions.json'
import workspace from './locales/en.workspace.json'

// One catalog per screen group keeps parallel work out of each other's way: base (shared), ask (C18), versions
// (C9c), run (C11, C11a), workspace (C9, C9a, C10). Keys must be unique across them.
const en = { ...base, ...ask, ...versions, ...run, ...workspace }

/** Registers the catalogs with the SDK runtime (once per runtime; tests start a fresh one each). */
export function registerMessages(): void {
  registerNamespace(APP_ID, async (locale) => (locale.split('-')[0] === 'en' ? en : {}))
}

registerMessages()
