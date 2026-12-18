import type { ApprovalRecord, DraftingSnapshot, GenerationJob, SectionWorkspace } from '../../domain/entities/drafting'

const methodology: SectionWorkspace = {
  id: 'sec-methodology',
  tenderId: 'tender-1',
  tenderSectionRef: 'methodology',
  sectionType: 'methodology',
  tenderTitle: 'Digital Transformation Program',
  deliverableName: 'Technical Proposal',
  sectionName: 'Methodology',
  grade: 'A',
  version: 12,
  latestVersion: 13,
  viewingVersion: 12,
  slaDays: 2,
  role: 'Preparator',
  requiredFactsComplete: 4,
  requiredFactsTotal: 5,
  completeness: 92,
  unsupportedCount: 2,
  openGaps: 1,
  heading: 'Our implementation approach',
  paragraphs: [
    'The proposed implementation approach follows a phased delivery model covering discovery, build and transition.',
  ],
  reviewStatus: 'draft',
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
    { id: 'uc-1', text: 'The company has delivered 120 enterprise implementations.', disposition: 'open' },
  ],
  gaps: [{ id: 'gap-1', title: 'Client Reference', requirement: 'Required by Tender', disposition: 'open' }],
}

const executive: SectionWorkspace = {
  id: 'sec-exec',
  tenderId: 'tender-1',
  tenderSectionRef: 'executive_summary',
  sectionType: 'executive_summary',
  tenderTitle: 'Digital Transformation Program',
  deliverableName: 'Technical Proposal',
  sectionName: 'Executive Summary',
  grade: 'B',
  version: 4,
  latestVersion: 4,
  viewingVersion: 4,
  slaDays: 3,
  role: 'Reviewer',
  requiredFactsComplete: 3,
  requiredFactsTotal: 3,
  completeness: 100,
  unsupportedCount: 0,
  openGaps: 0,
  heading: 'What this proposal delivers',
  paragraphs: [
    'This summary states the outcomes, the team, and the commitments the buyer can hold the supplier to.',
  ],
  reviewStatus: 'in_review',
  bodyHtml: '',
  sources: [
    {
      id: 'src-exec-1',
      name: 'Evaluation-Criteria.pdf',
      page: 2,
      confidence: 'A',
      quote: 'The executive summary shall state outcomes, team, and commitments in no more than two pages.',
      whySelected: 'Defines what the executive summary must contain',
    },
  ],
  comments: [
    {
      id: 'c-exec-1',
      author: 'Commercial',
      body: 'State the warranty period in the opening paragraph.',
      status: 'open',
      at: '2026-11-03T11:00:00Z',
    },
  ],
  unsupportedClaims: [],
  gaps: [],
}

const risk: SectionWorkspace = {
  id: 'sec-risk',
  tenderId: 'tender-1',
  tenderSectionRef: 'risk_matrix',
  sectionType: 'risk_matrix',
  tenderTitle: 'Digital Transformation Program',
  deliverableName: 'Technical Proposal',
  sectionName: 'Risk Matrix',
  grade: 'A',
  version: 2,
  latestVersion: 2,
  viewingVersion: 2,
  slaDays: 5,
  role: 'Preparator',
  requiredFactsComplete: 6,
  requiredFactsTotal: 6,
  completeness: 88,
  unsupportedCount: 0,
  openGaps: 1,
  heading: 'How we treat delivery risk',
  paragraphs: [
    'Each material risk has an owner, a trigger, and a response that is reviewed before submission.',
  ],
  reviewStatus: 'draft',
  bodyHtml: '',
  sources: [
    {
      id: 'src-risk-1',
      name: 'Risk-Register.xlsx',
      page: 1,
      confidence: 'A',
      quote: 'Data migration slips when the source extract is late; the response is a parallel rehearsal.',
      whySelected: 'Primary risk and the agreed response',
    },
  ],
  comments: [],
  unsupportedClaims: [],
  gaps: [{ id: 'gap-risk-1', title: 'Residual risk owner', requirement: 'Named owner for each residual risk', disposition: 'open' }],
}

const generation: GenerationJob = {
  id: 'gen-tech-1',
  title: 'Technical Proposal Generation',
  status: 'awaiting_outline',
  progress: 72,
  currentStage: 'Generating Methodology',
  outline: ['Executive Summary', 'Organization Profile', 'Technical Approach', 'Delivery Plan', 'Risk Matrix'],
  sections: [
    { id: 's1', name: 'Executive Summary', status: 'done', grade: 'A', progress: 100, sources: 12, claimsVerified: 9 },
    { id: 's2', name: 'Company Profile', status: 'done', grade: 'A', progress: 100, sources: 18, claimsVerified: 14 },
    { id: 's3', name: 'Methodology', status: 'running', grade: 'A', progress: 85, sources: 27, claimsVerified: 18 },
    { id: 's4', name: 'Deliverables', status: 'pending' },
    { id: 's5', name: 'Risk Management', status: 'pending' },
    { id: 's6', name: 'Pricing', status: 'pending' },
  ],
}

const pausedGeneration: GenerationJob = {
  id: 'gen-quota',
  title: 'Commercial Schedule Generation',
  status: 'suspended',
  progress: 40,
  currentStage: 'Waiting for token quota',
  outline: ['Pricing', 'Assumptions'],
  quotaExhausted: true,
  sections: [
    { id: 'q1', name: 'Pricing', status: 'running', progress: 40, sources: 4, claimsVerified: 1 },
    { id: 'q2', name: 'Assumptions', status: 'pending' },
  ],
}

const approval: ApprovalRecord = {
  id: 'apr-tech-1',
  deliverableName: 'Technical Proposal',
  grade: 'A',
  supportedClaims: 84,
  openComments: 3,
  openGaps: 1,
  hash: 'AB23C8913FE12D44A901…',
  signatureAvailable: true,
  signed: false,
}

const scheduleApproval: ApprovalRecord = {
  id: 'apr-schedule',
  deliverableName: 'Commercial Schedule',
  grade: 'B',
  supportedClaims: 12,
  openComments: 0,
  openGaps: 0,
  hash: 'CC11D0028AB44E91B770…',
  signatureAvailable: false,
  signed: false,
}

/** A fresh copy of the fixture snapshot. Unknown ids are absent, so they cannot look like a real record. */
export function createSnapshot(): DraftingSnapshot {
  return structuredClone({
    sections: [methodology, executive, risk],
    jobs: [generation, pausedGeneration],
    approvals: [approval, scheduleApproval],
  })
}

export const SECTION_LIST = [
  { id: 'sec-methodology', name: 'Methodology', deliverable: 'Technical Proposal', mode: 'draft' as const },
  { id: 'sec-exec', name: 'Executive Summary', deliverable: 'Technical Proposal', mode: 'review' as const },
  { id: 'sec-risk', name: 'Risk Matrix', deliverable: 'Technical Proposal', mode: 'draft' as const },
]
