import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { NetworkError } from '@bcbp-solutions-fzc-llc/frontend-sdk/problem'
import { useHasPermission, useReadOnly, useRouteTemplate, useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import type { CollectionType, Scope } from '../../domain/entities/generation'
import { priorRefinementFor, validatePrompt } from '../../domain/rules/ask'
import { APP_ID } from '../../shared/constants/app'
import { AnswerView, Refusal, type AnswerRecord } from '../components/ask/AnswerView'
import { PromptField } from '../components/ask/PromptField'
import { SearchResults } from '../components/ask/SearchResults'
import { ProblemNotice } from '../components/drafting/ProblemNotice'
import { PageHeader, Panel, PrimaryButton, SecondaryButton } from '../components/drafting/ui'
import { useGenerationSession } from '../features/useGenerationSession'
import { useSearch } from '../features/useSearch'

const HISTORY_LIMIT = 10
type Mode = 'ask' | 'search'

/**
 * C18 Ask and search: /drafting/tenders/:tenderId/ask (that tender, company history and the reference library) and
 * /drafting/ask (company history and the reference library only, never a tender). Answers stream through the
 * generation session; searches are plain reads and are never cached. Nothing here writes into a Section.
 */
export default function AskPage() {
  const { tenderId } = useParams()
  useRouteTemplate(tenderId ? '/t/:slug/drafting/tenders/:tenderId/ask' : '/t/:slug/drafting/ask')
  const t = useT(APP_ID)
  const readOnly = useReadOnly()
  const canRead = useHasPermission('read', 'tender')
  const { session, state } = useGenerationSession()
  const search = useSearch()

  const [mode, setMode] = useState<Mode>('ask')
  const [question, setQuestion] = useState('')
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<readonly AnswerRecord[]>([])
  const [asked, setAsked] = useState('')
  const serial = useRef(0)
  // Refinement ids already reported to R&G: each choice is sent once, on the next request.
  const reported = useRef(new Set<string>())

  const types: readonly CollectionType[] = tenderId ? ['tender', 'tenant', 'reference'] : ['tenant', 'reference']
  const scope: Scope = { ...(tenderId ? { tenderId } : {}), collectionTypes: types }
  // Spec §2.8: asking and searching need `answer` / `search` on the collection (shell hint: read:tender). Asking
  // spends AI tokens, so a read-only workspace turns it off; searching is a read and stays.
  const askBlocked = readOnly ? t('ask.readOnly') : !canRead ? t('ask.noAccess') : undefined
  const searchBlocked = !canRead ? t('ask.noAccess') : undefined

  /** The refinement R&G offered on the last search, if the user has not yet been heard on it. */
  function prior(next: string, discarded = false) {
    const refinement = search.state.status === 'done' ? search.state.result.refinement : undefined
    if (!refinement || reported.current.has(refinement.refinementId)) return undefined
    reported.current.add(refinement.refinementId)
    return priorRefinementFor({ refinement, discarded }, next)
  }

  /** The finished answer moves to the history when the next question starts or the user rephrases. */
  function archive() {
    const record: AnswerRecord | undefined =
      state.status === 'verified'
        ? { id: `a-${(serial.current += 1)}`, question: asked, text: state.text, verdict: state.verdict }
        : state.status === 'refused'
          ? { id: `a-${(serial.current += 1)}`, question: asked, text: '', verdict: state.verdict }
          : undefined
    if (record) setHistory((h) => [record, ...h].slice(0, HISTORY_LIMIT))
  }

  function ask() {
    if (validatePrompt(question) || session.active) return
    archive()
    setAsked(question)
    const priorRefinement = prior(question)
    void session.start({
      kind: 'answer',
      body: { question, scope, requestedMode: 'assistance', ...(priorRefinement ? { priorRefinement } : {}) },
    })
  }

  function rephrase() {
    archive()
    session.reset()
  }

  function runSearch(text: string) {
    if (validatePrompt(text)) return
    const priorRefinement = prior(text)
    search.run({ query: text, scope, ...(priorRefinement ? { priorRefinement } : {}) })
  }

  const done = search.state.status === 'done' ? search.state : undefined
  const failed = search.state.status === 'failed' ? search.state : undefined
  const streaming = state.status === 'connecting' || state.status === 'blocking' || state.status === 'phase1'
  const announce = streaming
    ? t('ask.generating')
    : state.status === 'verified'
      ? t('ask.answer.status')
      : state.status === 'refused'
        ? t('ask.refusal.found')
        : ''

  const tab = (value: Mode) => (
    <button
      key={value}
      type="button"
      role="tab"
      id={`ask-tab-${value}`}
      aria-selected={mode === value}
      aria-controls="ask-panel"
      onClick={() => setMode(value)}
      className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium ${mode === value ? 'border-aura-primary bg-aura-primary-soft text-aura-text' : 'border-aura-border bg-white text-aura-muted dark:bg-aura-surface'}`}
    >
      {t(`ask.mode.${value}`)}
    </button>
  )

  return (
    <div className="space-y-4">
      <PageHeader title={t('app.title')} section={t('ask.title')} subtitle={t('ask.subtitle')} />
      <p className="m-0 text-sm text-aura-muted">{tenderId ? t('ask.scope.tender') : t('ask.scope.all')}</p>

      <div role="tablist" aria-label={t('ask.mode')} className="flex gap-2">
        {(['ask', 'search'] as const).map(tab)}
      </div>

      <div id="ask-panel" role="tabpanel" aria-labelledby={`ask-tab-${mode}`}>
        {mode === 'ask' ? (
          <Panel title={t('ask.mode.ask')}>
            <div className="space-y-4">
              <PromptField id="ask-question" label={t('ask.field.question')} value={question} onChange={setQuestion} onSubmit={ask} disabled={session.active} />
              <PrimaryButton
                disabled={Boolean(askBlocked) || Boolean(validatePrompt(question)) || session.active}
                title={askBlocked}
                onClick={ask}
              >
                {t('ask.submit')}
              </PrimaryButton>

              <p className="sr-only" role="status" aria-live="polite">{announce}</p>

              {state.status === 'connecting' ? <p className="m-0 text-sm font-medium text-aura-primary">{t('ask.connecting')}</p> : null}
              {state.status === 'blocking' ? <p className="m-0 text-sm font-medium text-aura-primary">{t('ask.verifying')}</p> : null}
              {state.status === 'phase1' ? (
                <div className="space-y-2 text-sm">
                  <p className="m-0 font-medium text-aura-primary">{t('ask.generating')}</p>
                  {/* Provisional markers stay inert superscripts until the verdict. */}
                  <p className="m-0 whitespace-pre-wrap leading-6" aria-busy="true">
                    {state.text.split(/(\[c-\d+\])/).map((part, i) =>
                      /^\[c-\d+\]$/.test(part) ? <sup key={i} className="text-[11px] text-aura-muted">{part}</sup> : part,
                    )}
                  </p>
                </div>
              ) : null}
              {streaming ? (
                <SecondaryButton onClick={() => session.stop()} title={t('ask.stopHint')}>
                  {t('ask.stop')}
                </SecondaryButton>
              ) : null}

              {state.status === 'verified' ? (
                <AnswerView
                  key={state.verdict.generationId}
                  record={{ id: 'current', question: asked, text: state.text, verdict: state.verdict }}
                  textNote={
                    state.textState === 'loading' ? (
                      <p className="m-0 text-aura-muted">{t('ask.text.loading')}</p>
                    ) : state.textState === 'unavailable' ? (
                      <p className="m-0 text-aura-muted">{t('ask.text.unavailable')}</p>
                    ) : undefined
                  }
                />
              ) : null}

              {state.status === 'refused' ? <Refusal verdict={state.verdict} onRephrase={rephrase} /> : null}

              {state.status === 'unverified' ? (
                <div className="space-y-3 text-sm">
                  <p className="m-0 font-semibold text-amber-800">
                    {state.reason === 'stopped'
                      ? t('ask.unverified.stopped')
                      : state.reason === 'error'
                        ? t('ask.unverified.error')
                        : state.waiting
                          ? t('ask.unverified.waiting')
                          : t('ask.unverified.dropped')}
                  </p>
                  {state.text ? <p className="m-0 whitespace-pre-wrap leading-6">{state.text}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    {state.reason === 'dropped' && !state.waiting ? (
                      <PrimaryButton onClick={() => void session.replay()}>{t('ask.checkResult')}</PrimaryButton>
                    ) : null}
                    {state.reason !== 'dropped' ? (
                      <SecondaryButton onClick={() => void session.retry()}>{t('ask.tryAgain')}</SecondaryButton>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {state.status === 'failed-before-start' ? (
                <ProblemNotice
                  error={state.problem ?? new NetworkError(false, '')}
                  context={{ op: 'answer', onTender: Boolean(tenderId) }}
                  tenderId={tenderId}
                  onRetry={() => void session.retry()}
                >
                  <SecondaryButton onClick={() => session.reset()}>{t('ask.refusal.rephrase')}</SecondaryButton>
                </ProblemNotice>
              ) : null}
            </div>
          </Panel>
        ) : (
          <Panel title={t('ask.mode.search')}>
            <div className="space-y-4">
              <PromptField id="search-query" label={t('ask.field.query')} value={query} onChange={setQuery} onSubmit={() => runSearch(query)} />
              <PrimaryButton
                disabled={Boolean(searchBlocked) || Boolean(validatePrompt(query)) || search.state.status === 'loading'}
                title={searchBlocked}
                onClick={() => runSearch(query)}
              >
                {t('ask.searchSubmit')}
              </PrimaryButton>
              <div aria-live="polite">
                {search.state.status === 'loading' ? <p className="m-0 text-sm text-aura-primary">{t('ask.search.loading')}</p> : null}
                {failed ? (
                  <ProblemNotice
                    error={failed.error}
                    context={{ op: 'search', onTender: Boolean(tenderId) }}
                    tenderId={tenderId}
                    onRetry={() => search.run(failed.request)}
                  />
                ) : null}
                {done ? (
                  <SearchResults
                    result={done.result}
                    tenderId={tenderId}
                    onDiscardRefinement={() => {
                      // The user's words go out again, carrying the choice as `discarded`.
                      const words = done.request.query
                      const priorRefinement = prior(words, true)
                      search.run({ query: words, scope, ...(priorRefinement ? { priorRefinement } : {}) })
                    }}
                    onTryDifferent={() => document.getElementById('search-query')?.focus()}
                  />
                ) : null}
              </div>
            </div>
          </Panel>
        )}
      </div>

      {history.length > 0 ? (
        <Panel title={t('ask.history')}>
          <p className="m-0 mb-2 text-xs text-aura-muted">{t('ask.history.note')}</p>
          <ul className="m-0 list-none space-y-2 p-0">
            {history.map((r) => (
              <li key={r.id}>
                <details className="rounded-lg border border-aura-border px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-medium">{r.question}</summary>
                  <div className="mt-3">
                    {r.verdict.refusal ? <p className="m-0 text-aura-muted">{t('ask.history.refused')}</p> : <AnswerView record={r} />}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  )
}
