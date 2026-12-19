// Drafting's logs, through the SDK's /logging only (never console, never a logger of our own). The SDK redacts
// sensitive field names and, inside web-shell, ships the records with the page's identity and trace id.
import { getLogger, type LogLevel } from '@bcbp-solutions-fzc-llc/frontend-sdk/logging'
import { APP_ID } from '../../shared/constants/app'

/** One log record. Fields are bounded facts (a screen, a status), never draft text, evidence or tokens. */
export function log(level: LogLevel, message: string, fields?: Record<string, unknown>): void {
  getLogger({ mfe: APP_ID })[level](message, fields)
}
