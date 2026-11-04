import { useEffect, useState } from 'react'
import { EvidenceGradeBadge, PrimaryButton, SecondaryButton } from './ui'

type Props = {
  open: boolean
  onClose: () => void
  onInsert: (message: string) => void
}

type Phase = 'form' | 'streaming' | 'verified' | 'quota'

export function AskAiDrawer({ open, onClose, onInsert }: Props) {
  const [phase, setPhase] = useState<Phase>('form')
  const [action, setAction] = useState('Draft Section')
  const [instruction, setInstruction] = useState('Improve methodology')
  const [scope, setScope] = useState({ tender: true, history: true, library: true })
  const [streamText, setStreamText] = useState('')

  useEffect(() => {
    if (!open) {
      setPhase('form')
      setStreamText('')
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function generate() {
    if (instruction.toLowerCase().includes('quota')) {
      setPhase('quota')
      return
    }
    setPhase('streaming')
    setStreamText('')
    const chunks = [
      'The proposed implementation ',
      'approach follows a phased ',
      'delivery model covering discovery, ',
      'build and transition activities.',
    ]
    let i = 0
    const timer = window.setInterval(() => {
      setStreamText((prev) => prev + (chunks[i] ?? ''))
      i += 1
      if (i >= chunks.length) {
        window.clearInterval(timer)
        window.setTimeout(() => setPhase('verified'), 600)
      }
    }, 280)
  }

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 cursor-default bg-black/30"
        aria-label="Close AI assistant"
        onClick={onClose}
      />
      <aside
        className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,24rem)] flex-col border-l border-cyan-200 bg-white shadow-xl dark:bg-aura-surface"
        role="dialog"
        aria-labelledby="ask-ai-title"
      >
        <div className="flex items-center justify-between border-b border-cyan-100 px-4 py-3">
          <h2 id="ask-ai-title" className="m-0 text-base font-semibold text-cyan-800">
            AI Assistant
          </h2>
          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {phase === 'form' ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">Action</p>
                {['Draft Section', 'Improve Text', 'Ask Question', 'Extract Table'].map((item) => (
                  <label key={item} className="mb-1 flex items-center gap-2">
                    <input
                      type="radio"
                      name="ai-action"
                      checked={action === item}
                      onChange={() => setAction(item)}
                    />
                    {item}
                  </label>
                ))}
              </div>
              <label className="block text-xs font-semibold uppercase text-aura-muted">
                Instruction
                <textarea
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  className="mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm normal-case"
                  rows={3}
                />
              </label>
              <div>
                <p className="m-0 mb-2 text-xs font-semibold uppercase text-aura-muted">Scope</p>
                {(
                  [
                    ['tender', 'Tender Document'],
                    ['history', 'Company History'],
                    ['library', 'Reference Library'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="mb-1 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={scope[key]}
                      onChange={(e) => setScope((s) => ({ ...s, [key]: e.target.checked }))}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <PrimaryButton onClick={generate}>Generate</PrimaryButton>
            </div>
          ) : null}

          {phase === 'streaming' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-medium text-cyan-700">Generating...</p>
              <p className="m-0 whitespace-pre-wrap leading-6">{streamText}</p>
              {streamText ? (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-[12px] text-indigo-900">
                  [Provisional Citation]
                  <br />
                  Tender.pdf Page 22
                </div>
              ) : null}
              <p className="m-0 text-xs text-aura-muted">Verifying Evidence...</p>
            </div>
          ) : null}

          {phase === 'verified' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 text-base font-semibold text-emerald-700">✅ VERIFIED</p>
              <EvidenceGradeBadge grade="A" />
              <dl className="m-0 grid gap-2">
                <div className="flex justify-between">
                  <dt className="text-aura-muted">Completeness Score</dt>
                  <dd className="m-0 font-semibold">95%</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-aura-muted">Supported Claims</dt>
                  <dd className="m-0 font-semibold">18</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-aura-muted">Missing Requirement</dt>
                  <dd className="m-0 font-semibold">1</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                <PrimaryButton
                  onClick={() => {
                    onInsert('AI draft inserted into section.')
                    onClose()
                  }}
                >
                  Insert As Draft
                </PrimaryButton>
                <SecondaryButton onClick={onClose}>Discard</SecondaryButton>
              </div>
            </div>
          ) : null}

          {phase === 'quota' ? (
            <div className="space-y-3 text-sm">
              <p className="m-0 font-semibold text-amber-800">⚠ AI Credits Exhausted</p>
              <p className="m-0 text-aura-muted">Generation is paused.</p>
              <p className="m-0 text-aura-muted">Automatic resume available.</p>
              <PrimaryButton onClick={() => onInsert('Upgrade plan opened (mock).')}>
                Upgrade Plan
              </PrimaryButton>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  )
}
