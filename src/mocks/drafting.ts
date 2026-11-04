import type {
  ApprovalRecord,
  GenerationJob,
  SectionWorkspace,
} from '../types/drafting'

export const MOCK_SECTION: SectionWorkspace = {
  id: 'sec-methodology',
  tenderTitle: 'Digital Transformation Program',
  deliverableName: 'Technical Proposal',
  sectionName: 'Methodology',
  grade: 'A',
  version: 12,
  latestVersion: 13,
  slaDays: 2,
  role: 'Preparator',
  requiredFactsComplete: 4,
  requiredFactsTotal: 5,
  completeness: 92,
  unsupportedCount: 2,
  openGaps: 1,
  bodyHtml: '',
  sources: [
    {
      id: 'src-1',
      name: 'Tender.pdf',
      page: 22,
      confidence: 'A',
      quote:
        'The Supplier shall describe a phased implementation approach covering discovery, build, and transition.',
      whySelected: 'Matches methodology requirement in evaluation criteria §4.2',
    },
    {
      id: 'src-2',
      name: 'Company-History.pdf',
      page: 8,
      confidence: 'B',
      quote: 'Delivered 40+ public-sector transformation programmes since 2018.',
      whySelected: 'Supports organisational capability claims',
    },
  ],
  comments: [
    {
      id: 'c-1',
      author: 'Sarah J.',
      body: 'Missing evidence for enterprise implementation count.',
      status: 'open',
      at: '2026-11-02T09:12:00Z',
    },
    {
      id: 'c-2',
      author: 'Legal Review',
      body: 'Clarify warranty wording before approval.',
      status: 'open',
      at: '2026-11-02T08:40:00Z',
    },
    {
      id: 'c-3',
      author: 'Tech Lead',
      body: 'Phasing looks good — resolved after citation added.',
      status: 'resolved',
      at: '2026-11-01T16:20:00Z',
    },
  ],
  unsupportedClaims: [
    {
      id: 'uc-1',
      text: 'The company has delivered 120 enterprise implementations.',
    },
  ],
  gaps: [
    {
      id: 'gap-1',
      title: 'Client Reference',
      requirement: 'Required by Tender',
    },
  ],
}

export const MOCK_APPROVAL: ApprovalRecord = {
  id: 'apr-tech-1',
  deliverableName: 'Technical Proposal',
  grade: 'A',
  supportedClaims: 84,
  openComments: 3,
  openGaps: 1,
  hash: 'AB23C8913FE12D44A901…',
  signatureAvailable: true,
}

export const MOCK_GENERATION: GenerationJob = {
  id: 'gen-tech-1',
  title: 'Technical Proposal Generation',
  status: 'awaiting_outline',
  progress: 72,
  currentStage: 'Generating Methodology',
  outline: [
    'Executive Summary',
    'Organization Profile',
    'Technical Approach',
    'Delivery Plan',
    'Risk Matrix',
  ],
  sections: [
    { id: 's1', name: 'Executive Summary', status: 'done', grade: 'A', progress: 100, sources: 12, claimsVerified: 9 },
    { id: 's2', name: 'Company Profile', status: 'done', grade: 'A', progress: 100, sources: 18, claimsVerified: 14 },
    { id: 's3', name: 'Methodology', status: 'running', grade: 'A', progress: 85, sources: 27, claimsVerified: 18 },
    { id: 's4', name: 'Deliverables', status: 'pending' },
    { id: 's5', name: 'Risk Management', status: 'pending' },
    { id: 's6', name: 'Pricing', status: 'pending' },
  ],
}

export const SECTION_LIST = [
  { id: 'sec-methodology', name: 'Methodology', deliverable: 'Technical Proposal', mode: 'draft' as const },
  { id: 'sec-exec', name: 'Executive Summary', deliverable: 'Technical Proposal', mode: 'review' as const },
  { id: 'sec-risk', name: 'Risk Matrix', deliverable: 'Technical Proposal', mode: 'draft' as const },
]

export function getSection(id: string): SectionWorkspace | undefined {
  if (!SECTION_LIST.some((s) => s.id === id) && id !== MOCK_SECTION.id) return undefined
  return { ...MOCK_SECTION, id, sectionName: SECTION_LIST.find((s) => s.id === id)?.name ?? MOCK_SECTION.sectionName }
}
