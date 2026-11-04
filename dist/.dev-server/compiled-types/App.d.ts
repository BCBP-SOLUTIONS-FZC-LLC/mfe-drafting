import './index.css';
export type DraftingAppProps = {
    userLabel?: string;
    onLogout?: () => void;
};
export default function App(props: DraftingAppProps): import("react").JSX.Element;
