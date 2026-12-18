import { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { APP_ID } from '../../../shared/constants/app'
import { useDismiss } from '../../../shared/hooks/useDismiss'
import { useFocusTrap } from '../../../shared/hooks/useFocusTrap'
import { QuotaNotice } from './QuotaNotice'
import { EvidenceGradeBadge, PrimaryButton, SecondaryButton } from './ui'

const ACTIONS = ['draft', 'improve', 'question', 'extract'] as const
const SCOPES = ['tender', 'history', 'library'] as const

type Props = {
  open: boolean
  canWrite?: boolean
  onClose: () => void
  onInsert: (message: string) => void
}

type Phase = 'form' | 'streaming' | 'verified' | 'quota'

export function AskAiDrawer({ open, canWrite = true, onClose, onInsert }: Props) {
  const t = useT(APP_ID)
  const [phase, setPhase] = useState<Phase>('form')
  const [action, setAction] = useState<(typeof ACTIONS)[number]>('draft')
  const [instruction, setInstruction] = useState(() => t('askAi.instructionDefault'))
  const [scope, setScope] = useState({ tender: true, history: true, library: true })
  const [streamText, setStreamText] = useState('')
  const panelRef = useRef<HTMLElement>(null)
  const timers = useRef<number[]>([])
  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearInterval(id)
    timers.current = []
  }, [])
  useEffect(() => {
    if (!open) clearTimers()
    return clearTimers
  }, [open, clearTimers])
  const close = useCallback(() => {
    clearTimers()
    onClose()
  }, [clearTimers, onClose])
  useDismiss(open, close, { panelRef, trigger: '[data-ask-ai-trigger]' })
  useFocusTrap(open, panelRef)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      setPhase('form')
      setStreamText('')
    }
  }

  if (!open) return null

  function generate() {
    clearTimers()
    if (instruction.toLowerCase().includes('quota')) {
      setPhase('quota')
      return
    }
    setPhase('streaming')
    setStreamText('')
    const chunks = [t('askAi.stream.1'), t('askAi.stream.2'), t('askAi.stream.3'), t('askAi.stream.4')]
    let i = 0
    const timer = window.setInterval(() => {
      const chunk = chunks[i] ?? ''
      i += 1
      setStreamText((prev) => prev + chunk)
      if (i >= chunks.length) {
        window.clearInterval(timer)
        timers.current = timers.current.filter((id) => id !== timer)
        const pause = window.setTimeout(() => setPhase('verified'), 600)
        timers.current.push(pause)
      }
    }, 280)
    timers.current.push(timer)
  }

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 cursor-default bg-black/30"
        aria-label={t('askAi.closeLabel')}
        onClick={onClose}
      />
      <aside
        ref={panelRef}
        className="fixed inset-y-0 end-0 z-50 flex w-[min(100%,24rem)] flex-col border-s border-cyan-200 bg-white shadow-xl dark:border-aura-border dark:bg-aura-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-ai-title"
      >
        <div className="flex items-center justify-between border-b border-cyan-100 px-4 py-3">
          <h2 id="ask-ai-title" className="m-0 text-base font-semibold text-cyan-800">
            {t('askAi.title')}
          </h2>
          <SecondaryButton onClick={onClose}>{t('common.close')}</SecondaryButton>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {phase === 'form' ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.action')}</p>
                {ACTIONS.map((item) => (
                  <label key={item} className="mb-1 flex items-center gap-2">
                    <input
                      type="radio"
                      name="ai-action"
                      checked={action === item}
                      onChange={() => setAction(item)}
                    />
                    {t(`askAi.${item}`)}
                  </label>
                ))}
              </div>
              <label className="block text-xs font-semibold uppercase text-aura-muted">
                {t('askAi.instruction')}
                <textarea
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  className="mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm normal-case"
                  rows={3}
                />
              </label>
              <div>
                <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">{t('askAi.scope')}</p>
                {SCOPES.map((key) => (
                  <label key={key} className="mb-1 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={scope[key]}
                      onChange={(e) => setScope((s) => ({ ...s, [key]: e.target.checked }))}
                    />
                    {t(`askAi.scope.${key}`)}
                  </label>
                ))}
              </div>
              <PrimaryButton disabled={!canWrite} onClick={generate}>{t('askAi.generate')}</PrimaryButton>
            </div>
          ) : null}

          {phase === 'streaming' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-medium text-cyan-700">{t('askAi.generating')}</p>
              <p className="m-0 whitespace-pre-wrap leading-6">{streamText}</p>
              {streamText ? (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-[12px] text-indigo-900 dark:border-aura-border dark:bg-aura-primary-soft dark:text-aura-text">
                  {t('askAi.citation')}
                  <br />
                  {t('askAi.citationSource')}
                </div>
              ) : null}
              <p className="m-0 text-xs text-aura-muted">{t('askAi.verifying')}</p>
            </div>
          ) : null}

          {phase === 'verified' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 text-base font-semibold text-emerald-700">{t('askAi.verified')}</p>
              <EvidenceGradeBadge grade="A" />
              <dl className="m-0 grid gap-2">
                <div className="flex justify-between">
                  <dt className="text-aura-muted">{t('askAi.completeness')}</dt>
                  <dd className="m-0 font-semibold">95%</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-aura-muted">{t('askAi.supported')}</dt>
                  <dd className="m-0 font-semibold">18</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-aura-muted">{t('askAi.missing')}</dt>
                  <dd className="m-0 font-semibold">1</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                <PrimaryButton
                  disabled={!canWrite}
                  onClick={() => {
                    onInsert(t('askAi.insertText'))
                    onClose()
                  }}
                >
                  {t('askAi.insert')}
                </PrimaryButton>
                <SecondaryButton onClick={onClose}>{t('askAi.discard')}</SecondaryButton>
              </div>
            </div>
          ) : null}

          {phase === 'quota' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-semibold text-amber-800 dark:text-aura-accent-amber">{t('askAi.quota')}</p>
              <p className="m-0 text-aura-muted">{t('askAi.paused')}</p>
              <QuotaNotice />
            </div>
          ) : null}
        </div>
      </aside>
    </>
  )
}
