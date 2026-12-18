// What a user sees when the workspace's monthly AI (LLM token) allowance is used up: the Commercial
// spec's `quota_exhausted` rule (§9.4). Owners and admins (`manage:subscription`) get "Buy tokens"
// (/billing/add-ons) and "Upgrade plan" (/billing) in the billing remote; everyone else is told to ask
// their admin. Either way the reset date is shown: the quota month is the UTC calendar month (§2.2).
// A limit and its numbers come from Commercial (UM-T1), never from here.
import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useHasPermission, useT, useWorkspace } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import { PrimaryButton, SecondaryButton } from './ui'

/** The first moment of next month in UTC, when the monthly quota resets. */
export function quotaResetsAt(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
}

export function QuotaNotice() {
  const t = useT(APP_ID)
  const canBuy = useHasPermission('manage', 'subscription')
  const workspace = useWorkspace()
  const auth = tryGetConfig()?.auth
  const root = auth && workspace?.slug ? `${auth.workspacePathPrefix}${workspace.slug}` : ''
  const resets = formatDate(quotaResetsAt(), { dateStyle: 'long' })

  if (!canBuy) {
    return <p className="m-0 text-sm text-aura-muted">{t('quota.askAdmin', { date: resets })}</p>
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="m-0 text-aura-muted">{t('quota.owner', { date: resets })}</p>
      <div className="flex flex-wrap gap-2">
        <PrimaryButton onClick={() => navigate('billing', `${root}/billing/add-ons`)}>{t('quota.buyTokens')}</PrimaryButton>
        <SecondaryButton onClick={() => navigate('billing', `${root}/billing`)}>{t('quota.upgrade')}</SecondaryButton>
      </div>
    </div>
  )
}
