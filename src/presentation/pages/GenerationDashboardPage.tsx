import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  useRouteTemplate,
  useT,
} from "@bcbp-solutions-fzc-llc/frontend-sdk/react";
import { APP_ID } from "../../shared/constants/app";
import { LoadState, NotFound } from "../components/drafting/LoadState";
import { QuotaNotice } from "../components/drafting/QuotaNotice";
import {
  EvidenceGradeBadge,
  MessageBanner,
  PageHeader,
  Panel,
  PrimaryButton,
  ProgressBar,
} from "../components/drafting/ui";
import { useDependencies } from "../dependencies";
import { useGeneration, useJobs } from "../features/useDraftingData";
import { useDraftingAccess } from "../features/useDraftingAccess";
import type { GenerationJob } from "../../domain/entities/drafting";

function jobStatus(
  t: (key: string) => string,
  status: GenerationJob["status"],
): string {
  if (status === "awaiting_outline")
    return t("generation.status.awaiting_outline");
  if (status === "running") return t("generation.status.running");
  if (status === "suspended") return t("generation.status.suspended");
  return t("generation.status.complete");
}

export default function GenerationDashboardPage() {
  useRouteTemplate("/t/:slug/drafting/generate/:jobId");
  const t = useT(APP_ID);
  const { canWrite } = useDraftingAccess();
  const { useCases, telemetry } = useDependencies();
  const { jobId = "" } = useParams();
  const loaded = useGeneration(jobId);
  const jobs = useJobs();
  const job = loaded.data;
  const [outlineApproved, setOutlineApproved] = useState(false);

  if (job === null) return <NotFound>{t("generation.notFound")}</NotFound>;
  if (!job) return <LoadState failed={loaded.failed} retry={loaded.retry} />;

  const others = (jobs.data ?? []).filter((item) => item.id !== job.id);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("app.title")}
        section={t("nav.generation")}
        subtitle={t("generation.subtitle", { title: job.title })}
        actions={
          <Link
            to="/drafting"
            className="text-sm text-aura-primary no-underline"
          >
            {t("common.back")}
          </Link>
        }
      />

      {canWrite ? null : (
        <MessageBanner tone="warning">{t("permission.denied")}</MessageBanner>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          {job.status === "awaiting_outline" ? (
            <Panel
              title={t("generation.awaiting")}
              actions={
                <span className="text-xs text-amber-700">
                  {t("generation.awaitingStatus")}
                </span>
              }
            >
              <ol className="m-0 list-decimal space-y-1 ps-5 text-sm">
                {job.outline.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <PrimaryButton
                  disabled={!canWrite}
                  onClick={() => {
                    useCases.approveOutline.execute(job.id);
                    telemetry.actionFinished("approve_outline", "success");
                    setOutlineApproved(true);
                  }}
                >
                  {t("common.approve")}
                </PrimaryButton>
              </div>
              {outlineApproved ? (
                <p className="mt-3 text-sm">
                  {t("generation.outlineApproved")}
                </p>
              ) : null}
            </Panel>
          ) : null}

          {job.status === "running" ? (
            <Panel title={t("generation.progress")}>
              <ProgressBar value={job.progress} />
              <p className="mt-2 text-2xl font-semibold">{job.progress}%</p>
              <p className="mt-1 text-sm text-aura-muted">
                {t("generation.stage", { stage: job.currentStage })}
              </p>
              <p className="mt-2 text-sm">{t("generation.outlineApproved")}</p>
            </Panel>
          ) : null}

          {job.status === "suspended" || job.quotaExhausted ? (
            <Panel title={t("generation.paused")}>
              <p className="m-0 text-sm font-semibold text-amber-800">
                {t("generation.quota")}
              </p>
              <p className="mt-2 m-0 text-sm text-aura-muted">
                {t("generation.quotaBody")}
              </p>
              <div className="mt-3">
                <QuotaNotice />
              </div>
            </Panel>
          ) : null}

          <Panel title={t("generation.sections")}>
            <ul className="m-0 list-none space-y-3 p-0">
              {job.sections.map((section) => (
                <li
                  key={section.id}
                  className="rounded-xl border border-aura-border px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-aura-text">
                      {section.name}
                    </span>
                    {section.grade ? (
                      <EvidenceGradeBadge grade={section.grade} />
                    ) : null}
                  </div>
                  {section.status !== "pending" ? (
                    <div className="mt-3 grid gap-2 text-xs text-aura-muted sm:grid-cols-3">
                      <span>
                        {t("generation.sectionProgress", {
                          value: section.progress ?? 0,
                        })}
                      </span>
                      <span>
                        {t("generation.sources", {
                          count: section.sources ?? 0,
                        })}
                      </span>
                      <span>
                        {t("generation.claims", {
                          count: section.claimsVerified ?? 0,
                        })}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 m-0 text-xs text-aura-muted">
                      {t("common.pending")}
                    </p>
                  )}
                  {section.status === "running" && section.progress != null ? (
                    <div className="mt-2">
                      <ProgressBar value={section.progress} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="min-w-0">
          <Panel title={t("generation.otherJobs")}>
            {others.length === 0 ? (
              <p className="m-0 text-sm text-aura-muted">
                {t("generation.noOtherJobs")}
              </p>
            ) : (
              <ul className="m-0 list-none space-y-2 p-0">
                {others.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/drafting/generate/${item.id}`}
                      className="text-sm text-aura-primary no-underline"
                    >
                      {t("generation.jobLink", {
                        title: item.title,
                        status: jobStatus(t, item.status),
                      })}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
