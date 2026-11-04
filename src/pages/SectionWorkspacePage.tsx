import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  EvidenceGradeBadge,
  MessageBanner,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../components/drafting/ui'
import { AskAiDrawer } from '../components/drafting/AskAiDrawer'
import { getSection } from '../mocks/drafting'
import type { SectionMode } from '../types/drafting'

export default function SectionWorkspacePage() {
  const { slug = 'demo', sectionId = '' } = useParams()
  const [params] = useSearchParams()
  const mode = (params.get('mode') === 'review' ? 'review' : 'draft') as SectionMode
  const section = getSection(sectionId)
  const [message, setMessage] = useState<string | null>(null)
  const [askAiOpen, setAskAiOpen] = useState(false)
  const [conflictOpen, setConflictOpen] = useState(false)
  const [reviewDecision, setReviewDecision] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [comments, setComments] = useState(section?.comments ?? [])

  const openComments = useMemo(() => comments.filter((c) => c.status === 'open'), [comments])

  if (!section) {
    return (
      <div className="rounded-xl border border-aura-border bg-white p-8 text-center text-sm text-aura-muted">
        Section not found.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Drafting"
        section="Section workspace"
        subtitle={`${section.deliverableName} · ${section.sectionName}`}
        actions={
          <Link to={`/t/${slug}/drafting`} className="text-sm text-aura-primary no-underline">
            Back to drafting
          </Link>
        }
      />

      <div className="rounded-xl border border-aura-border bg-white shadow-sm dark:bg-aura-surface">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <EvidenceGradeBadge grade={section.grade} />
          <label className="text-sm text-aura-muted">
            Version{' '}
            <select className="ml-1 rounded-md border border-aura-border px-2 py-1 text-sm text-aura-text">
              <option>v{section.version}</option>
              <option>v{section.latestVersion}</option>
            </select>
          </label>
          <span className="text-sm text-aura-muted">SLA {section.slaDays} Days</span>
          <span className="text-sm text-aura-muted">Role: {section.role}</span>
          <span className="text-sm font-medium text-aura-text">
            Required Facts {section.requiredFactsComplete}/{section.requiredFactsTotal} Complete
          </span>
          <div className="ml-auto flex gap-2">
            <Link
              to={`?mode=draft`}
              className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${
                mode === 'draft' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'
              }`}
            >
              Draft
            </Link>
            <Link
              to={`?mode=review`}
              className={`rounded-full px-3 py-1 text-xs font-medium no-underline ${
                mode === 'review' ? 'bg-aura-primary-soft text-aura-primary' : 'text-aura-muted'
              }`}
            >
              Review
            </Link>
          </div>
        </div>
      </div>

      {message ? <MessageBanner tone="info">{message}</MessageBanner> : null}

      {mode === 'review' ? (
        <div className="rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface">
          <EvidenceGradeBadge grade={section.grade} />
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <p className="m-0">Completeness {section.completeness}%</p>
            <p className="m-0">Unsupported Claims: {section.unsupportedCount}</p>
            <p className="m-0">Open Gaps: {section.openGaps}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_360px]">
        <aside className="rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface">
          <h2 className="m-0 text-sm font-semibold">Sources</h2>
          <input
            type="search"
            placeholder="Search Source"
            className="mt-3 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
            aria-label="Search Source"
          />
          <ul className="mt-3 m-0 space-y-3 p-0 list-none">
            {section.sources.map((source) => (
              <li key={source.id} className="rounded-lg border border-aura-border p-3">
                <p className="m-0 text-sm font-medium">{source.name}</p>
                <p className="mt-1 text-xs text-aura-muted">Page {source.page}</p>
                <div className="mt-2">
                  <EvidenceGradeBadge grade={source.confidence} />
                </div>
                <p className="mt-2 rounded bg-indigo-50 px-2 py-1 font-mono text-[12px] text-indigo-900">
                  {source.quote}
                </p>
                <p className="mt-2 text-xs text-aura-muted">Why selected: {source.whySelected}</p>
              </li>
            ))}
          </ul>
        </aside>

        <main className="rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface">
          {mode === 'draft' ? (
            <div className="mb-3 flex flex-wrap gap-1 border-b border-aura-border pb-3 text-xs text-aura-muted">
              {['B', 'I', 'H1', 'H2', 'Cite', 'List'].map((tool) => (
                <button
                  key={tool}
                  type="button"
                  className="cursor-pointer rounded border border-aura-border px-2 py-1 hover:bg-aura-hover"
                >
                  {tool}
                </button>
              ))}
            </div>
          ) : null}

          <article
            className={`space-y-4 text-sm leading-6 text-aura-text ${mode === 'review' ? 'select-text' : ''}`}
            style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}
          >
            <h3 className="m-0 text-xl font-semibold">Our implementation approach</h3>
            <p className="m-0">
              The proposed implementation approach follows a phased delivery model covering discovery,
              build and transition.{' '}
              <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-800">
                [1]
              </span>
            </p>

            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-amber-950">
              <p className="m-0 font-medium">{section.unsupportedClaims[0]?.text}</p>
              <p className="mt-2 m-0 text-xs">⚠ No supporting evidence found</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <SecondaryButton onClick={() => setMessage('Citation picker opened (mock).')}>
                  Add Citation
                </SecondaryButton>
                <SecondaryButton onClick={() => setMessage('Statement removed (mock).')}>
                  Remove Statement
                </SecondaryButton>
                <SecondaryButton onClick={() => setMessage('Risk accepted for unsupported claim.')}>
                  Accept Risk
                </SecondaryButton>
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-red-400 bg-red-50/60 px-3 py-3 text-red-900">
              <p className="m-0 text-xs font-semibold uppercase tracking-wide">Missing Information</p>
              <p className="mt-1 m-0 font-medium">{section.gaps[0]?.title}</p>
              <p className="mt-1 m-0 text-xs">{section.gaps[0]?.requirement}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <SecondaryButton onClick={() => setMessage('Information requested (mock).')}>
                  Request Information
                </SecondaryButton>
                <SecondaryButton onClick={() => setMessage('Gap ignored for now.')}>
                  Ignore For Now
                </SecondaryButton>
              </div>
            </div>

            <p className="m-0 rounded bg-yellow-100 px-2 py-1">
              ⚠ Unsupported Claim — capability statement needs evidence before final approval.
            </p>
          </article>

          {mode === 'draft' ? (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-aura-border pt-4">
              <PrimaryButton onClick={() => setMessage('Draft saved.')}>Save Draft</PrimaryButton>
              <SecondaryButton onClick={() => setAskAiOpen(true)}>Ask AI</SecondaryButton>
              <SecondaryButton onClick={() => setMessage('Regeneration queued.')}>Regenerate</SecondaryButton>
              <PrimaryButton onClick={() => setMessage('Submitted for review.')}>
                Submit For Review
              </PrimaryButton>
              <SecondaryButton onClick={() => setConflictOpen(true)}>
                Simulate Version Conflict
              </SecondaryButton>
            </div>
          ) : (
            <div className="mt-5 space-y-3 border-t border-aura-border pt-4">
              <h3 className="m-0 text-sm font-semibold">Review Decision</h3>
              {(['Approve', 'Return To Draft', 'Accept Assumption'] as const).map((option) => (
                <label key={option} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="review-decision"
                    checked={reviewDecision === option}
                    onChange={() => setReviewDecision(option)}
                  />
                  {option}
                </label>
              ))}
              <label className="block text-xs font-medium text-aura-muted">
                Comment
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="mt-1 w-full rounded-md border border-aura-border px-2.5 py-2 text-sm"
                  rows={3}
                />
              </label>
              <PrimaryButton
                onClick={() => {
                  if (!reviewDecision) {
                    setMessage('Select a review decision.')
                    return
                  }
                  setMessage(`Review decision submitted: ${reviewDecision}`)
                }}
              >
                Submit Decision
              </PrimaryButton>
            </div>
          )}
        </main>

        <aside className="rounded-xl border border-aura-border bg-white p-3 shadow-sm dark:bg-aura-surface">
          <h2 className="m-0 text-sm font-semibold text-purple-700">
            Open Comments ({openComments.length})
          </h2>
          <ul className="mt-3 m-0 space-y-3 p-0 list-none">
            {openComments.map((comment) => (
              <li key={comment.id} className="rounded-lg border border-purple-200 bg-purple-50/50 p-3">
                <p className="m-0 text-sm font-semibold text-purple-900">{comment.author}</p>
                <p className="mt-1 m-0 text-[13px] text-aura-text">{comment.body}</p>
                <div className="mt-2 flex gap-2">
                  <SecondaryButton
                    onClick={() =>
                      setComments((prev) =>
                        prev.map((c) => (c.id === comment.id ? { ...c, status: 'resolved' } : c)),
                      )
                    }
                  >
                    Resolve
                  </SecondaryButton>
                  <SecondaryButton onClick={() => setMessage(`Reply started for ${comment.author}.`)}>
                    Reply
                  </SecondaryButton>
                </div>
              </li>
            ))}
          </ul>
          <h3 className="mb-0 mt-4 text-sm font-semibold">Resolved Issues</h3>
          <ul className="mt-2 m-0 space-y-2 p-0 list-none text-[13px] text-aura-muted">
            {comments
              .filter((c) => c.status === 'resolved')
              .map((comment) => (
                <li key={comment.id}>
                  {comment.author}: {comment.body}
                </li>
              ))}
          </ul>
        </aside>
      </div>

      {conflictOpen && mode === 'draft' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="w-full max-w-md rounded-xl border border-aura-border bg-white p-5 shadow-xl dark:bg-aura-surface"
            role="dialog"
            aria-labelledby="version-conflict-title"
          >
            <h2 id="version-conflict-title" className="m-0 text-lg font-semibold">
              Version Conflict
            </h2>
            <p className="mt-2 text-sm text-aura-muted">A newer version exists.</p>
            <p className="mt-3 text-sm">
              Your Version : <strong>v{section.version}</strong>
            </p>
            <p className="mt-1 text-sm">
              Latest Version : <strong>v{section.latestVersion}</strong>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <SecondaryButton onClick={() => setMessage('Diff viewer opened (mock).')}>
                View Diff
              </SecondaryButton>
              <SecondaryButton
                onClick={() => {
                  setConflictOpen(false)
                  setMessage('Changes merged into latest version.')
                }}
              >
                Merge Changes
              </SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  setConflictOpen(false)
                  setMessage('Local draft discarded.')
                }}
              >
                Discard Mine
              </PrimaryButton>
            </div>
          </div>
        </div>
      ) : null}

      <AskAiDrawer open={askAiOpen} onClose={() => setAskAiOpen(false)} onInsert={(text) => setMessage(text)} />
    </div>
  )
}
