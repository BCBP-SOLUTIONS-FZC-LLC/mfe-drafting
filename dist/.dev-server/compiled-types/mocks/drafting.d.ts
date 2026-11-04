import type { ApprovalRecord, GenerationJob, SectionWorkspace } from '../types/drafting';
export declare const MOCK_SECTION: SectionWorkspace;
export declare const MOCK_APPROVAL: ApprovalRecord;
export declare const MOCK_GENERATION: GenerationJob;
export declare const SECTION_LIST: ({
    id: string;
    name: string;
    deliverable: string;
    mode: "draft";
} | {
    id: string;
    name: string;
    deliverable: string;
    mode: "review";
})[];
export declare function getSection(id: string): SectionWorkspace | undefined;
