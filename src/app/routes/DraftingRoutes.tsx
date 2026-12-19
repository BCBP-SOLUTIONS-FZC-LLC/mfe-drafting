import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { slugFromPath } from "@bcbp-solutions-fzc-llc/frontend-sdk/auth";
import { tryGetConfig } from "@bcbp-solutions-fzc-llc/frontend-sdk/config";
import PageLayout from "../layouts/PageLayout";
import AskPage from "../../presentation/pages/AskPage";
import ApproveSignPage from "../../presentation/pages/ApproveSignPage";
import DraftingHomePage from "../../presentation/pages/DraftingHomePage";
import GenerationDashboardPage, {
  LegacyGenerationRedirect,
} from "../../presentation/pages/GenerationDashboardPage";
import SectionWorkspacePage, {
  SectionRedirect,
} from "../../presentation/pages/SectionWorkspacePage";
import SectionVersionsPage from "../../presentation/pages/SectionVersionsPage";
import SourcesPage from "../../presentation/pages/SourcesPage";

/**
 * The query cache is not keyed by workspace, so it is emptied when the workspace in the URL changes without this
 * remote remounting (a draft read in one workspace is never shown in another).
 */
export function WorkspaceCacheGuard() {
  const client = useQueryClient();
  const { pathname } = useLocation();
  const workspace = useRef<string | undefined>(undefined);
  useEffect(() => {
    const now = workspaceBasename(window.location.pathname);
    if (workspace.current !== undefined && workspace.current !== now)
      client.clear();
    workspace.current = now;
  }, [pathname, client]);
  return null;
}

export function DraftingRoutes() {
  return (
    <>
      <WorkspaceCacheGuard />
      <Routes>
        <Route element={<PageLayout />}>
          <Route index element={<DraftingHomePage />} />
          <Route
            path="tenders/:tenderId/sections/:sectionRef"
            element={<SectionWorkspacePage />}
          />
          {/* The pre-C9 link shape (home page, notifications): resolved to the Tender identifiers. */}
          <Route path="sections/:sectionId" element={<SectionRedirect />} />
          <Route path="approve/:deliverableId" element={<ApproveSignPage />} />
          <Route
            path="tenders/:tenderId/generations/:generationId"
            element={<GenerationDashboardPage />}
          />
          <Route
            path="generate/:jobId"
            element={<LegacyGenerationRedirect />}
          />
          <Route path="sources/:retrievalSetId" element={<SourcesPage />} />
          <Route path="ask" element={<AskPage />} />
          <Route path="tenders/:tenderId/ask" element={<AskPage />} />
          <Route
            path="tenders/:tenderId/sections/:sectionRef/versions"
            element={<SectionVersionsPage />}
          />
        </Route>
      </Routes>
    </>
  );
}

/** The shell's router basename for `pathname`: '<workspacePathPrefix><slug>', or '' outside a workspace. */
export function workspaceBasename(pathname: string): string {
  const auth = tryGetConfig()?.auth;
  const slug = auth && slugFromPath(pathname, auth);
  return slug ? `${auth.workspacePathPrefix}${slug}` : "";
}
