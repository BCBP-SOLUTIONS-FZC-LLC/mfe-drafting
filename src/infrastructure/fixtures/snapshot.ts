import type { ApprovalRecord, DraftingSnapshot, GenerationJob, SectionWorkspace } from '../../domain/entities/drafting'

const methodology: SectionWorkspace = {
  id: 'sec-methodology',
  tenderId: 'tender-1',
  tenderSectionRef: 'methodology',
  sectionType: 'methodology',
  tenderTitle: 'Digital Transformation Program',
  deliverableName: 'Technical Proposal',
  sectionName: 'Methodology',
  evidenceTier: 'SUPPORTED',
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
      rank: 1,
      quote:
        'The Supplier shall describe a phased implementation approach covering discovery, build, and transition.',
      whySelected: 'Matches methodology requirement in evaluation criteria §4.2',
    },
    {
      id: 'src-2',
      name: 'Company-History.pdf',
      page: 8,
      rank: 2,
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
  evidenceTier: 'PARTIAL',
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
      rank: 1,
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
  evidenceTier: 'SUPPORTED',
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
      rank: 1,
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
  tenderId: 'tender-1',
  title: 'Technical Proposal Generation',
  status: 'awaiting_outline_approval',
  progress: 72,
  currentStage: 'stage1',
  outline: {
    state: 'ready',
    version: 1,
    gateExpiresAt: '2026-12-25T00:00:00.000Z',
    sections: [
      { ref: 'executive_summary', type: 'executive_summary' },
      { ref: 'organization_profile', type: 'organization_profile' },
      { ref: 'technical_approach', type: 'technical_approach' },
      { ref: 'delivery_plan', type: 'delivery_plan' },
      { ref: 'risk_matrix', type: 'risk_matrix' },
    ],
  },
  sections: [
    { id: 's1', name: 'Executive Summary', state: 'complete', evidenceTier: 'SUPPORTED', progress: 100, sources: 12, claimsVerified: 9 },
    { id: 's2', name: 'Company Profile', state: 'complete', evidenceTier: 'SUPPORTED', progress: 100, sources: 18, claimsVerified: 14, flaggedForReview: true },
    { id: 's3', name: 'Methodology', state: 'generating', progress: 85, sources: 27, claimsVerified: 18 },
    { id: 's4', name: 'Deliverables', state: 'pending' },
    { id: 's5', name: 'Risk Management', state: 'pending' },
    { id: 's6', name: 'Pricing', state: 'pending' },
  ],
}

const pausedGeneration: GenerationJob = {
  id: 'gen-quota',
  tenderId: 'tender-1',
  title: 'Commercial Schedule Generation',
  status: 'suspended',
  failureReason: 'quota_exhausted',
  progress: 40,
  currentStage: 'stage2',
  outline: {
    state: 'approved',
    version: 2,
    sections: [
      { ref: 'pricing', type: 'pricing' },
      { ref: 'assumptions', type: 'assumptions' },
    ],
  },
  sections: [
    { id: 'q1', name: 'Pricing', state: 'generating', progress: 40, sources: 4, claimsVerified: 1 },
    { id: 'q2', name: 'Assumptions', state: 'pending' },
  ],
}

/** A finished run with a gap and a failed section: neither blocks the document. */
const finishedGeneration: GenerationJob = {
  id: 'gen-finished',
  tenderId: 'tender-1',
  title: 'Pricing Schedule Generation',
  status: 'complete',
  progress: 100,
  currentStage: 'coherence',
  outline: {
    state: 'approved',
    version: 1,
    sections: [
      { ref: 'pricing', type: 'pricing' },
      { ref: 'assumptions', type: 'assumptions' },
      { ref: 'exclusions', type: 'exclusions' },
    ],
  },
  sections: [
    { id: 'd1', name: 'Pricing', state: 'complete', evidenceTier: 'PARTIAL', progress: 100, sources: 6, claimsVerified: 5 },
    { id: 'd2', name: 'Assumptions', state: 'gap', gapReason: 'insufficient_twice' },
    { id: 'd3', name: 'Exclusions', state: 'failed', failureReason: 'inference_unavailable' },
  ],
}

const approval: ApprovalRecord = {
  id: 'apr-tech-1',
  deliverableName: 'Technical Proposal',
  evidenceTier: 'SUPPORTED',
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
  evidenceTier: 'PARTIAL',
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
    jobs: [generation, pausedGeneration, finishedGeneration],
    approvals: [approval, scheduleApproval],
  })
}

export const SECTION_LIST = [
  { id: 'sec-methodology', name: 'Methodology', deliverable: 'Technical Proposal', mode: 'draft' as const },
  { id: 'sec-exec', name: 'Executive Summary', deliverable: 'Technical Proposal', mode: 'review' as const },
  { id: 'sec-risk', name: 'Risk Matrix', deliverable: 'Technical Proposal', mode: 'draft' as const },
]
