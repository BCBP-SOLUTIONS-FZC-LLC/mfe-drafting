// The one way a failed R&G call is shown: a sentence by error code, the follow-up it needs (quota, missing
// documents, try again, reload), and "Copy details" with the trace id (prompt "Errors"; LLM-UX-14).
import { useState, type ReactNode } from 'react'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import { describeProblem, missingInput, problemDetailsText, type ProblemContext } from '../../features/problemMessages'
import { useWorkspaceRoot } from '../../features/useWorkspaceRoot'
import { QuotaNotice } from './QuotaNotice'
import { SecondaryButton } from './ui'

type Props = {
  error: unknown
  context?: ProblemContext
  /** The tender the call was for; enables the missing-documents links. */
  tenderId?: string
  onRetry?: () => void
  onReload?: () => void
  /** Extra content under the message (for example a "Rephrase" button). */
  children?: ReactNode
}

export function ProblemNotice({ error, context, tenderId, onRetry, onReload, children }: Props) {
  const t = useT(APP_ID)
  const root = useWorkspaceRoot()
  const [copied, setCopied] = useState(false)
  const view = describeProblem(error, context)
  const missing = view.action === 'missing-input' ? missingInput(error) : undefined

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(problemDetailsText(view))
      setCopied(true)
    } catch {
      // Clipboard access can be refused; the ids are also in the page for the user to read.
    }
  }

  return (
    <div className="space-y-3 text-sm" role="alert">
      <p className="m-0 font-semibold text-red-700">{t(`problem.${view.key}`, view.values)}</p>
      {view.accessNote ? <p className="m-0 text-xs text-aura-muted">{t('problem.accessNote')}</p> : null}
      {view.retryAfterSeconds ? (
        <p className="m-0 text-xs text-aura-muted">{t('problem.retryAfter', { seconds: view.retryAfterSeconds })}</p>
      ) : null}
      {view.action === 'quota' ? <QuotaNotice /> : null}
      {view.action === 'upgrade' ? <p className="m-0 text-aura-muted">{t('problem.upgradeHint')}</p> : null}
      {missing ? (
        <div className="space-y-2">
          <p className="m-0 text-aura-muted">
            {t('problem.missingDocuments', { roles: missing.missingRoles.join(', ') || missing.emptyCollections.join(', ') || '—' })}
          </p>
          {/* ⚠ GUESS: the tenders remote's C4 (documents) and C12 (gaps) paths; confirm with mfe-tender. */}
          {tenderId ? (
            <div className="flex flex-wrap gap-2">
              <SecondaryButton onClick={() => navigate('tenders', `${root}/tenders/${tenderId}/documents`)}>{t('problem.uploadDocuments')}</SecondaryButton>
              <SecondaryButton onClick={() => navigate('tenders', `${root}/tenders/${tenderId}/gaps`)}>{t('problem.viewGaps')}</SecondaryButton>
            </div>
          ) : null}
        </div>
      ) : null}
      {children}
      <div className="flex flex-wrap gap-2">
        {view.action === 'retry' && onRetry ? <SecondaryButton onClick={onRetry}>{t('problem.tryAgain')}</SecondaryButton> : null}
        {view.action === 'reload' && onReload ? <SecondaryButton onClick={onReload}>{t('problem.reload')}</SecondaryButton> : null}
        {problemDetailsText(view) ? (
          <SecondaryButton onClick={() => void copy()}>{copied ? t('problem.copied') : t('problem.copyDetails')}</SecondaryButton>
        ) : null}
      </div>
    </div>
  )
}
