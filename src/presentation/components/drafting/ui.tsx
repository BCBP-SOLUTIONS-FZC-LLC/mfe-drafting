import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import type { EvidenceGrade } from '../../../domain/entities/drafting'
import type { EvidenceTier } from '../../../domain/entities/generation'

export function PageHeader({
  title,
  section,
  subtitle,
  actions,
}: {
  title: string
  /** Selected submenu — rendered smaller than the main title, with a smaller › */
  section?: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1
          className="m-0 flex flex-wrap items-baseline gap-x-0 text-2xl font-semibold text-aura-text"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          <span>{title}</span>
          {section ? (
            <>
              <span className="mx-1.5 text-sm font-normal text-aura-muted" aria-hidden>
                &gt;
              </span>
              <span className="text-base font-medium text-aura-muted">{section}</span>
            </>
          ) : null}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-aura-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function Panel({
  title,
  children,
  actions,
  className = '',
}: {
  title?: string
  children: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-[18px] border border-white/70 bg-aura-surface shadow-dash p-4 ${className}`}>
      {title || actions ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title ? (
            <h2 className="m-0 text-sm font-semibold text-aura-text" style={{ fontFamily: 'Inter, sans-serif' }}>
              {title}
            </h2>
          ) : (
            <span />
          )}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'type'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className="cursor-pointer rounded-lg border-0 bg-[#8b5cf6] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-60"
    >
      {children}
    </button>
  )
}

/** Add citation, Ask AI, Replace, Export: the shell's accent fill. */
export function AccentButton({
  children,
  onClick,
  disabled,
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'type'>) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} {...rest} className="cursor-pointer rounded-lg border border-[var(--shell-accent-bg,#3dac89)] bg-[var(--shell-accent-bg,#3dac89)] px-3.5 py-2 text-sm font-medium text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60">
      {children}
    </button>
  )
}

/** An edit or a request (Regenerate, Accept risk, Request information): the shell's info fill. */
export function InfoButton({
  children,
  onClick,
  disabled,
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'type'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className="cursor-pointer rounded-lg border border-[var(--shell-info-bg,#0caedd)] bg-[var(--shell-info-bg,#0caedd)] px-3.5 py-2 text-sm font-medium text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  )
}

/** A destructive action (Remove statement, Ignore for now): the shell's danger fill. */
export function DangerButton({
  children,
  onClick,
  disabled,
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'type'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className="cursor-pointer rounded-lg border border-[var(--shell-danger-bg,#f03773)] bg-[var(--shell-danger-bg,#f03773)] px-3.5 py-2 text-sm font-medium text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  onClick,
  disabled,
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'type'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className="cursor-pointer rounded-lg border border-aura-border bg-white px-3.5 py-2 text-sm font-medium text-aura-text hover:bg-aura-hover disabled:opacity-60 dark:bg-aura-surface"
    >
      {children}
    </button>
  )
}

export function EvidenceGradeBadge({ grade }: { grade: EvidenceGrade }) {
  const t = useT(APP_ID)
  const map: Record<EvidenceGrade, { label: string; className: string }> = {
    A: { label: t('grade.A'), className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-aura-border dark:bg-aura-primary-soft dark:text-aura-text' },
    B: { label: t('grade.B'), className: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-aura-border dark:bg-aura-tertiary-soft dark:text-aura-text' },
    C: { label: t('grade.C'), className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-aura-border dark:bg-aura-accent-amber-soft dark:text-aura-text' },
    Weak: { label: t('grade.Weak'), className: 'border-orange-200 bg-orange-50 text-orange-800 dark:border-aura-border dark:bg-aura-accent-amber-soft dark:text-aura-text' },
    Ungraded: { label: t('grade.Ungraded'), className: 'border-red-200 bg-red-50 text-red-700 dark:border-aura-border dark:bg-aura-accent-coral-soft dark:text-aura-text' },
  }
  const item = map[grade]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${item.className}`}>
      {item.label}
    </span>
  )
}

export function EvidenceTierBadge({ tier }: { tier: EvidenceTier }) {
  const t = useT(APP_ID)
  const cls: Record<EvidenceTier, string> = {
    SUPPORTED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    PARTIAL: 'border-amber-200 bg-amber-50 text-amber-700',
    INSUFFICIENT: 'border-red-200 bg-red-50 text-red-700',
    // Not graded is grey, never green.
    NOT_COMPUTED: 'border-gray-300 bg-gray-100 text-gray-700',
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${cls[tier]}`}>
      {t(`tier.${tier}`)}
    </span>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-aura-hover">
      <div
        className="h-full rounded-full bg-[linear-gradient(90deg,#ff4fa3,#8b5cf6)]"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function MessageBanner({
  children,
  tone = 'info',
}: {
  children: ReactNode
  tone?: 'info' | 'warning' | 'danger' | 'success'
}) {
  const tones = {
    info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-aura-border dark:bg-aura-tertiary-soft dark:text-aura-text',
    warning: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-aura-border dark:bg-aura-accent-amber-soft dark:text-aura-text',
    danger: 'border-red-200 bg-red-50 text-red-900 dark:border-aura-border dark:bg-aura-accent-coral-soft dark:text-aura-text',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-aura-border dark:bg-aura-primary-soft dark:text-aura-text',
  }
  return <p className={`rounded-md border px-3 py-2 text-xs ${tones[tone]}`}>{children}</p>
}
