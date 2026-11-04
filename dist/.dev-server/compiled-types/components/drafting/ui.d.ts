import type { ReactNode } from 'react';
import type { EvidenceGrade } from '../../types/drafting';
export declare function PageHeader({ title, section, subtitle, actions, }: {
    title: string;
    /** Selected submenu — rendered smaller than the main title, with a smaller › */
    section?: string;
    subtitle?: string;
    actions?: ReactNode;
}): import("react").JSX.Element;
export declare function Panel({ title, children, actions, className, }: {
    title?: string;
    children: ReactNode;
    actions?: ReactNode;
    className?: string;
}): import("react").JSX.Element;
export declare function PrimaryButton({ children, onClick, disabled, }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
}): import("react").JSX.Element;
export declare function SecondaryButton({ children, onClick, disabled, }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
}): import("react").JSX.Element;
export declare function EvidenceGradeBadge({ grade }: {
    grade: EvidenceGrade;
}): import("react").JSX.Element;
export declare function ProgressBar({ value }: {
    value: number;
}): import("react").JSX.Element;
export declare function MessageBanner({ children, tone, }: {
    children: ReactNode;
    tone?: 'info' | 'warning' | 'danger' | 'success';
}): import("react").JSX.Element;
