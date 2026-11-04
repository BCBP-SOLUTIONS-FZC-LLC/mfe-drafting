import { Link, useParams } from 'react-router-dom'
import { EvidenceGradeBadge, PageHeader, Panel, PrimaryButton } from '../components/drafting/ui'
import { MOCK_APPROVAL, MOCK_GENERATION, SECTION_LIST } from '../mocks/drafting'

export default function DraftingHomePage() {
  const { slug = 'demo' } = useParams()
  const base = `/t/${slug}/drafting`

  return (
    <div className="space-y-4">
      <PageHeader
        title="Drafting"
        section="Overview"
        subtitle="Section workspaces, automated generation and deliverable approval. C9–C11."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Section workspaces (C9)">
          <ul className="m-0 space-y-2 p-0 list-none">
            {SECTION_LIST.map((section) => (
              <li key={section.id}>
                <Link
                  to={`${base}/sections/${section.id}?mode=${section.mode}`}
                  className="block rounded-lg border border-aura-border px-3 py-2 text-sm no-underline hover:bg-aura-hover"
                >
                  <span className="font-medium text-aura-text">{section.name}</span>
                  <span className="mt-0.5 block text-xs text-aura-muted">
                    {section.deliverable} · {section.mode}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Automated generation (C11)"
          actions={<EvidenceGradeBadge grade="A" />}
        >
          <p className="m-0 text-sm text-aura-muted">{MOCK_GENERATION.title}</p>
          <p className="mt-2 text-2xl font-semibold text-aura-text">{MOCK_GENERATION.progress}%</p>
          <p className="mt-1 text-xs text-aura-muted">{MOCK_GENERATION.currentStage}</p>
          <div className="mt-3">
            <Link to={`${base}/generate/${MOCK_GENERATION.id}`}>
              <PrimaryButton>Open dashboard</PrimaryButton>
            </Link>
          </div>
        </Panel>

        <Panel
          title="Approve & sign (C10)"
          actions={<EvidenceGradeBadge grade={MOCK_APPROVAL.grade} />}
        >
          <p className="m-0 text-sm font-medium text-aura-text">{MOCK_APPROVAL.deliverableName}</p>
          <p className="mt-2 text-xs text-aura-muted">
            {MOCK_APPROVAL.supportedClaims} supported claims · {MOCK_APPROVAL.openComments} comments
          </p>
          <div className="mt-3">
            <Link to={`${base}/approve/${MOCK_APPROVAL.id}`}>
              <PrimaryButton>Open approval</PrimaryButton>
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  )
}
