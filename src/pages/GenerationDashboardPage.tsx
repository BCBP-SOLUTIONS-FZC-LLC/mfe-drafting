import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  EvidenceGradeBadge,
  MessageBanner,
  PageHeader,
  Panel,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
} from '../components/drafting/ui'
import { MOCK_GENERATION } from '../mocks/drafting'
import type { GenerationJob } from '../types/drafting'

export default function GenerationDashboardPage() {
  const { slug = 'demo' } = useParams()
  const [job, setJob] = useState<GenerationJob>(MOCK_GENERATION)
  const [message, setMessage] = useState<string | null>(null)
  const [outlineMode, setOutlineMode] = useState(job.status === 'awaiting_outline')

  return (
    <div className="space-y-4">
      <PageHeader
        title="Drafting"
        section="Generation"
        subtitle={`${job.title} — outline approval, progress and suspended quota states.`}
        actions={
          <Link to={`/t/${slug}/drafting`} className="text-sm text-aura-primary no-underline">
            Back to drafting
          </Link>
        }
      />

      {message ? <MessageBanner tone="info">{message}</MessageBanner> : null}

      {outlineMode ? (
        <Panel title="Awaiting Outline Approval" actions={<span className="text-xs text-amber-700">Status: Awaiting Approval</span>}>
          <ol className="m-0 list-decimal space-y-1 pl-5 text-sm">
            {job.outline.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <SecondaryButton onClick={() => setMessage('Outline editor opened (mock).')}>Edit</SecondaryButton>
            <PrimaryButton
              onClick={() => {
                setOutlineMode(false)
                setJob((j) => ({ ...j, status: 'running', progress: 72 }))
                setMessage('Outline approved — generation started.')
              }}
            >
              Approve
            </PrimaryButton>
            <SecondaryButton onClick={() => setMessage('Outline regeneration queued.')}>
              Regenerate
            </SecondaryButton>
          </div>
        </Panel>
      ) : null}

      {!outlineMode && job.status !== 'suspended' ? (
        <Panel title="Overall Progress">
          <ProgressBar value={job.progress} />
          <p className="mt-2 text-2xl font-semibold">{job.progress}%</p>
          <p className="mt-1 text-sm text-aura-muted">Current Stage: {job.currentStage}</p>
        </Panel>
      ) : null}

      {job.status === 'suspended' || job.quotaExhausted ? (
        <Panel title="Generation Paused">
          <p className="m-0 text-sm font-semibold text-amber-800">Token Quota Reached</p>
          <p className="mt-2 m-0 text-sm text-aura-muted">
            Generation will automatically continue when quota becomes available.
          </p>
          <div className="mt-3">
            <PrimaryButton onClick={() => setMessage('Upgrade plan opened (mock).')}>Upgrade</PrimaryButton>
          </div>
        </Panel>
      ) : null}

      <Panel title="Sections">
        <ul className="m-0 space-y-3 p-0 list-none">
          {job.sections.map((section) => (
            <li
              key={section.id}
              className="rounded-xl border border-aura-border px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span>
                    {section.status === 'done' ? '✅' : section.status === 'running' ? '⏳' : '○'}
                  </span>
                  <span className="font-medium text-aura-text">{section.name}</span>
                </div>
                {section.grade ? <EvidenceGradeBadge grade={section.grade} /> : null}
              </div>
              {section.status !== 'pending' ? (
                <div className="mt-3 grid gap-2 text-xs text-aura-muted sm:grid-cols-3">
                  <span>Progress {section.progress ?? 0}%</span>
                  <span>Sources {section.sources ?? 0}</span>
                  <span>Claims {section.claimsVerified ?? 0} Verified</span>
                </div>
              ) : null}
              {section.status === 'running' && section.progress != null ? (
                <div className="mt-2">
                  <ProgressBar value={section.progress} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <SecondaryButton
          onClick={() => {
            setOutlineMode(true)
            setJob((j) => ({ ...j, status: 'awaiting_outline' }))
          }}
        >
          Show outline approval
        </SecondaryButton>
        <SecondaryButton
          onClick={() =>
            setJob((j) => ({
              ...j,
              status: 'suspended',
              quotaExhausted: true,
            }))
          }
        >
          Simulate quota pause
        </SecondaryButton>
        <SecondaryButton
          onClick={() =>
            setJob((j) => ({
              ...j,
              status: 'running',
              quotaExhausted: false,
              progress: 72,
            }))
          }
        >
          Resume running
        </SecondaryButton>
      </div>
    </div>
  )
}
