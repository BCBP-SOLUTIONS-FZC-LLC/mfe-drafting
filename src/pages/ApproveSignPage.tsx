import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  EvidenceGradeBadge,
  MessageBanner,
  PageHeader,
  Panel,
  PrimaryButton,
  SecondaryButton,
} from '../components/drafting/ui'
import { MOCK_APPROVAL } from '../mocks/drafting'

export default function ApproveSignPage() {
  const { slug = 'demo' } = useParams()
  const record = MOCK_APPROVAL
  const [message, setMessage] = useState<string | null>(null)
  const [mfaOpen, setMfaOpen] = useState(false)
  const [invalidated, setInvalidated] = useState(false)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Drafting"
        section="Approve & sign"
        subtitle={record.deliverableName}
        actions={
          <Link to={`/t/${slug}/drafting`} className="text-sm text-aura-primary no-underline">
            Back to drafting
          </Link>
        }
      />

      <div className="rounded-xl border border-aura-border bg-white p-4 shadow-sm dark:bg-aura-surface">
        <EvidenceGradeBadge grade={record.grade} />
      </div>

      {message ? <MessageBanner tone="info">{message}</MessageBanner> : null}
      {invalidated ? (
        <MessageBanner tone="warning">
          ⚠ Content changed since preview generation. Approval invalidated. A fresh preview has been
          generated.
        </MessageBanner>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Evidence Score">
          <dl className="m-0 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-aura-muted">Grade</dt>
              <dd className="m-0">
                <EvidenceGradeBadge grade={record.grade} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">Supported Claims</dt>
              <dd className="m-0 font-semibold">{record.supportedClaims}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">Open Comments</dt>
              <dd className="m-0 font-semibold">{record.openComments}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-aura-muted">Open Gaps</dt>
              <dd className="m-0 font-semibold">{record.openGaps}</dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="Artifact Preview"
          actions={
            <SecondaryButton onClick={() => setInvalidated(true)}>Simulate content change</SecondaryButton>
          }
        >
          <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-aura-border bg-aura-canvas text-sm text-aura-muted">
            PDF Viewer
          </div>
          <p className="mt-3 m-0 text-xs text-aura-muted">Document Hash</p>
          <p className="m-0 mt-1 font-mono text-sm">SHA256: {record.hash}</p>
        </Panel>
      </div>

      <Panel title="Declaration">
        <p className="m-0 text-sm text-aura-muted">
          Your approval confirms internal review approval only. It does not execute a legal contract.
        </p>
        <p className="mt-3 m-0 text-sm">
          Electronic Signature:{' '}
          <strong className="text-emerald-700">
            {record.signatureAvailable ? '✓ Available' : 'Unavailable'}
          </strong>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {invalidated ? (
            <PrimaryButton
              onClick={() => {
                setInvalidated(false)
                setMessage('Latest preview loaded.')
              }}
            >
              Review Latest
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={() => setMfaOpen(true)}>Approve & Sign</PrimaryButton>
          )}
        </div>
      </Panel>

      {mfaOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-md rounded-xl border border-aura-border bg-white p-6 text-center shadow-xl dark:bg-aura-surface"
            role="dialog"
            aria-labelledby="mfa-title"
          >
            <h2 id="mfa-title" className="m-0 text-xl font-semibold">
              Identity Verification Required
            </h2>
            <p className="mt-3 text-sm text-aura-muted">
              For signing approval you must re-authenticate.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <PrimaryButton
                onClick={() => {
                  setMfaOpen(false)
                  setMessage('Approval signed after MFA verification.')
                }}
              >
                Verify With MFA
              </PrimaryButton>
              <SecondaryButton onClick={() => setMfaOpen(false)}>Cancel</SecondaryButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
