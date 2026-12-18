import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import { MessageBanner, SecondaryButton } from './ui'

export function LoadState({ failed, retry }: { failed: boolean; retry: () => void }) {
  const t = useT(APP_ID)
  if (failed) {
    return (
      <MessageBanner tone="warning">
        {t('common.loadFailed')} <SecondaryButton onClick={retry}>{t('common.retry')}</SecondaryButton>
      </MessageBanner>
    )
  }
  return <p className="m-0 text-sm text-aura-muted">{t('common.loading')}</p>
}

export function NotFound({ children }: { children: string }) {
  return (
    <div className="rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-8 text-center text-sm text-aura-muted">
      {children}
    </div>
  )
}
