export type EvidenceGrade = 'A' | 'B' | 'C' | 'Weak' | 'Ungraded';
export type SectionMode = 'draft' | 'review';
export type SourceDoc = {
    id: string;
    name: string;
    page: number;
    confidence: EvidenceGrade;
    quote: string;
    whySelected: string;
};
export type ReviewComment = {
    id: string;
    author: string;
    body: string;
    status: 'open' | 'resolved';
    at: string;
};
export type UnsupportedClaim = {
    id: string;
    text: string;
};
export type GapMarker = {
    id: string;
    title: string;
    requirement: string;
};
export type SectionWorkspace = {
    id: string;
    tenderTitle: string;
    deliverableName: string;
    sectionName: string;
    grade: EvidenceGrade;
    version: number;
    latestVersion: number;
    slaDays: number;
    role: string;
    requiredFactsComplete: number;
    requiredFactsTotal: number;
    completeness: number;
    unsupportedCount: number;
    openGaps: number;
    bodyHtml: string;
    sources: SourceDoc[];
    comments: ReviewComment[];
    unsupportedClaims: UnsupportedClaim[];
    gaps: GapMarker[];
};
export type ApprovalRecord = {
    id: string;
    deliverableName: string;
    grade: EvidenceGrade;
    supportedClaims: number;
    openComments: number;
    openGaps: number;
    hash: string;
    signatureAvailable: boolean;
};
export type GenerationSection = {
    id: string;
    name: string;
    status: 'done' | 'running' | 'pending';
    grade?: EvidenceGrade;
    progress?: number;
    sources?: number;
    claimsVerified?: number;
};
export type GenerationJob = {
    id: string;
    title: string;
    status: 'awaiting_outline' | 'running' | 'suspended' | 'complete';
    progress: number;
    currentStage: string;
    outline: string[];
    sections: GenerationSection[];
    quotaExhausted?: boolean;
};
