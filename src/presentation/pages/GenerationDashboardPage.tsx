import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatDate } from "@bcbp-solutions-fzc-llc/frontend-sdk/i18n";
import {
  useRouteTemplate,
  useT,
} from "@bcbp-solutions-fzc-llc/frontend-sdk/react";
import { APP_ID } from "../../shared/constants/app";
import { LoadState, NotFound } from "../components/drafting/LoadState";
import { QuotaNotice } from "../components/drafting/QuotaNotice";
import {
  EvidenceTierBadge,
  MessageBanner,
  PageHeader,
  Panel,
  PrimaryButton,
  ProgressBar,
} from "../components/drafting/ui";
import { useDependencies } from "../dependencies";
import { useGeneration, useJobs } from "../features/useDraftingData";
import { useDraftingAccess } from "../features/useDraftingAccess";
import type { GenerationJob, SectionState } from "../../domain/entities/drafting";

type T = (key: string, vars?: Record<string, string | number>) => string;

/** The run status (eight values), never mixed with a section's state or an evidence tier. */
function jobStatus(t: T, status: GenerationJob["status"]): string {
  return t(`generation.status.${status}`);
}

/** Domain Profile labels come from Tender later; until then the section type, read as words. */
function typeLabel(type: string): string {
  const words = type.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function SectionStateChip({ state, t }: { state: SectionState; t: T }) {
  const tone: Record<SectionState, string> = {
    pending: "border-gray-300 bg-gray-100 text-gray-700",
    generating: "border-cyan-200 bg-cyan-50 text-cyan-800",
    complete: "border-emerald-200 bg-emerald-50 text-emerald-700",
    gap: "border-amber-200 bg-amber-50 text-amber-800",
    failed: "border-red-200 bg-red-50 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${tone[state]}`}
    >
      {t(`generation.sectionState.${state}`)}
    </span>
  );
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
  const [now] = useState(() => Date.now());

  if (job === null) return <NotFound>{t("generation.notFound")}</NotFound>;
  if (!job) return <LoadState failed={loaded.failed} retry={loaded.retry} />;

  const completeCount = job.sections.filter(
    (item) => item.state === "complete",
  ).length;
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
          {job.status === "awaiting_outline_approval" ? (
            <Panel
              title={t("generation.awaiting")}
              actions={
                <span className="text-xs text-amber-700">
                  {t("generation.awaitingStatus")}
                </span>
              }
            >
              <p className="m-0 mb-2 text-xs text-aura-muted">
                {t("generation.outlineVersion", { n: job.outline.version })}
                {job.outline.gateExpiresAt
                  ? ` · ${t("generation.expires", {
                      date: formatDate(new Date(job.outline.gateExpiresAt), {
                        dateStyle: "medium",
                      }),
                      days: Math.max(
                        0,
                        Math.ceil(
                          (Date.parse(job.outline.gateExpiresAt) - now) /
                            86_400_000,
                        ),
                      ),
                    })}`
                  : ""}
              </p>
              <ol className="m-0 list-decimal space-y-1 ps-5 text-sm">
                {job.outline.sections.map((item) => (
                  <li key={item.ref}>{typeLabel(item.type)}</li>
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

          {job.status === "generating" ? (
            <Panel title={t("generation.progress")}>
              <ProgressBar value={job.progress} />
              <p className="mt-2 text-2xl font-semibold">{job.progress}%</p>
              <p className="mt-1 text-sm text-aura-muted">
                {t("generation.stage", {
                  stage: t(`generation.stage.${job.currentStage}`),
                })}
              </p>
              <p className="mt-1 text-sm text-aura-muted">
                {t("generation.generatingCount", {
                  complete: completeCount,
                  total: job.sections.length,
                })}
              </p>
              <p className="mt-2 text-sm">{t("generation.outlineApproved")}</p>
            </Panel>
          ) : null}

          {job.status === "suspended" &&
          job.failureReason !== "tenant_suspended" ? (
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

          {job.status === "suspended" &&
          job.failureReason === "tenant_suspended" ? (
            <Panel title={t("generation.paused")}>
              <p className="m-0 text-sm text-aura-muted">
                {t("generation.status.suspended.tenant_suspended")}
              </p>
            </Panel>
          ) : null}

          {job.status === "failed" || job.status === "cancelled" ? (
            <Panel title={jobStatus(t, job.status)}>
              {job.failureReason ? (
                <p className="m-0 text-sm text-aura-muted" role="alert">
                  {t(`generation.failure.${job.failureReason}`)}
                </p>
              ) : null}
              <p className="mt-2 m-0 text-xs text-aura-muted">
                {t("generation.completedStayReadable")}
              </p>
            </Panel>
          ) : null}

          {job.status === "pending" ||
          job.status === "outline_building" ||
          job.status === "complete" ? (
            <Panel title={jobStatus(t, job.status)}>
              <p className="m-0 text-sm text-aura-muted">
                {t(`generation.statusNote.${job.status}`)}
              </p>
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
                    <span className="flex flex-wrap items-center gap-2">
                      <SectionStateChip state={section.state} t={t} />
                      {section.state === "complete" && section.evidenceTier ? (
                        <EvidenceTierBadge tier={section.evidenceTier} />
                      ) : null}
                      {section.flaggedForReview ? (
                        <span className="text-xs font-semibold text-amber-800">
                          {t("generation.flagged")}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  {section.state === "gap" || section.state === "failed" ? (
                    <p className="mt-2 m-0 text-xs text-aura-muted">
                      {section.state === "gap"
                        ? t("generation.gapNote", {
                            reason: section.gapReason ?? "",
                          })
                        : t(
                            `generation.failure.${section.failureReason ?? "internal"}`,
                          )}
                    </p>
                  ) : section.state !== "pending" ? (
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
                  {section.state === "generating" && section.progress != null ? (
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
