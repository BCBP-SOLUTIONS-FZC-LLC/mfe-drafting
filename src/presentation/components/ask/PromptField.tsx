import { formatNumber } from '@bcbp-solutions-fzc-llc/frontend-sdk/i18n'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { MAX_QUERY } from '../../../domain/entities/search'
import { validatePrompt } from '../../../domain/rules/ask'
import { APP_ID } from '../../../shared/constants/app'

type Props = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
}

/** The question and search box: live counter out of 4,000, NUL and whitespace-only refused (never sent). */
export function PromptField({ id, label, value, onChange, onSubmit, disabled }: Props) {
  const t = useT(APP_ID)
  const problem = validatePrompt(value)
  // An empty box is not an error until there is something odd in it; whitespace-only is.
  const shown = problem && (problem !== 'empty' || value.length > 0) ? problem : null
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold uppercase text-aura-muted">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={3}
        disabled={disabled}
        aria-invalid={Boolean(shown)}
        aria-describedby={`${id}-counter`}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !problem) onSubmit()
        }}
        className="w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
      />
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <span className="min-h-4 text-red-700" role={shown ? 'alert' : undefined}>
          {shown ? t(`ask.invalid.${shown}`) : ''}
        </span>
        <span id={`${id}-counter`} className={value.length > MAX_QUERY ? 'text-red-700' : 'text-aura-muted'}>
          {t('ask.counter', { n: formatNumber(value.length) })}
        </span>
      </div>
    </div>
  )
}
