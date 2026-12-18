// What a user sees when the workspace's monthly AI (LLM token) allowance is used up: the Commercial
// spec's `quota_exhausted` rule (§9.4). Owners and admins (`manage:subscription`) get "Buy tokens"
// (/billing/add-ons) and "Upgrade plan" (/billing) in the billing remote; everyone else is told to ask
// their admin. Either way the reset date is shown: the quota month is the UTC calendar month (§2.2).
// A limit and its numbers come from Commercial (UM-T1), never from here.
import { tryGetConfig } from '@bcbp-solutions-fzc-llc/frontend-sdk/config'
import { formatDate } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { navigate } from '@bcbp-solutions-fzc-llc/frontend-sdk/nav'
import { useApi, useHasPermission, useSessionContext, useT, useWorkspace } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import { PrimaryButton, SecondaryButton } from './ui'

/** The first moment of next month in UTC, when the monthly quota resets. */
export function quotaResetsAt(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
}

/** Context banner in billing (mfe-billing handoff 2026-12-18); cosmetic, no API change. */
const FROM = '?from=ai-quota'

/**
 * The reset date from Commercial UM-T1 `period.end`. A `conversion_split` period starts mid-month, so the
 * computed UTC month start can be wrong; it stays only as the fallback while loading or if UM-T1 fails.
 */
function useResetDate(): Date {
  const tenantId = useSessionContext()?.tenantId
  const { data } = useApi<{ period?: { end?: string } }>(
    async (api, signal) =>
      tenantId ? (await api.get<{ period?: { end?: string } }>('/v1/tenants/:id/usage', { params: { id: tenantId }, signal })).data : {},
    [tenantId],
  )
  const end = data?.period?.end ? new Date(data.period.end) : undefined
  return end && !Number.isNaN(end.getTime()) ? end : quotaResetsAt()
}

export function QuotaNotice() {
  const t = useT(APP_ID)
  const canBuy = useHasPermission('manage', 'subscription')
  // Upgrade only with change:plan: an admin holds manage:subscription but not change:plan and would land
  // on the billing overview without the upgrade action.
  const canUpgrade = useHasPermission('change', 'plan')
  const workspace = useWorkspace()
  const auth = tryGetConfig()?.auth
  const root = auth && workspace?.slug ? `${auth.workspacePathPrefix}${workspace.slug}` : ''
  const resets = formatDate(useResetDate(), { dateStyle: 'long' })

  if (!canBuy) {
    return <p className="m-0 text-sm text-aura-muted">{t('quota.askAdmin', { date: resets })}</p>
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="m-0 text-aura-muted">{t('quota.owner', { date: resets })}</p>
      <div className="flex flex-wrap gap-2">
        <PrimaryButton onClick={() => navigate('billing', `${root}/billing/add-ons${FROM}`)}>{t('quota.buyTokens')}</PrimaryButton>
        {canUpgrade && (
          <SecondaryButton onClick={() => navigate('billing', `${root}/billing${FROM}`)}>{t('quota.upgrade')}</SecondaryButton>
        )}
      </div>
    </div>
  )
}
