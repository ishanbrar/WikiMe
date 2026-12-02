"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticleJson } from "@/types/article";
import type { GenerationLogEntry, GenerationRunStep } from "@/lib/generationRun";
import { formatUnknownError } from "@/lib/formatError";

function stepMarker(step: GenerationRunStep): string {
  if (step.status === "success") return "✓";
  if (step.status === "error") return "✕";
  if (step.status === "skipped") return "—";
  if (step.status === "active") return "…";
  return "○";
}

function stepProgressPercent(steps: GenerationRunStep[]): number {
  if (!steps.length) return 0;
  const done = steps.filter(
    (s) => s.status === "success" || s.status === "skipped",
  ).length;
  const active = steps.some((s) => s.status === "active") ? 0.5 : 0;
  return Math.min(100, Math.round(((done + active) / steps.length) * 100));
}

export function GenerationProgress({
  detail,
  startedAt,
  onCancel,
  canCancel,
  steps,
  logs,
  showAdminBadge,
  errorMessage,
  hasUploads = false,
  onDismiss,
  subjectName,
  headshotUrl,
  previewArticle,
}: {
  detail?: string;
  startedAt: number;
  onCancel?: () => void;
  canCancel?: boolean;
  steps?: GenerationRunStep[];
  logs?: GenerationLogEntry[];
  showAdminBadge?: boolean;
  errorMessage?: string | unknown;
  /** Headshot, screenshots, or extra photos — longer generation time */
  hasUploads?: boolean;
  onDismiss?: () => void;
  subjectName?: string;
  headshotUrl?: string;
  previewArticle?: ArticleJson | null;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const hasErrorMessage =
    typeof errorMessage === "string"
      ? errorMessage.trim().length > 0
      : errorMessage != null;
  const errorText = hasErrorMessage ? formatUnknownError(errorMessage) : "";
  const stepFailed = steps?.some((s) => s.status === "error") ?? false;
  const failed = stepFailed || Boolean(errorText);
  const progressPct = useMemo(
    () => (steps?.length ? stepProgressPercent(steps) : 0),
    [steps],
  );
  const showSlowHint = !failed && elapsed >= 90;
  const showPhotoTimeHint = hasUploads && !failed && elapsed < 90;

  const activeStep = steps?.find((s) => s.status === "active");
  const activeStepDetail = activeStep?.detail?.trim();

  const primaryHint = hasUploads
    ? "Photos and prose are processing in parallel. Keep this tab open."
    : "Drafting and verifying citations. Keep this tab open.";

  const statusLine =
    activeStepDetail ||
    detail?.trim() ||
    (failed ? "Something went wrong" : "Working on your article…");

  const displayTitle =
    previewArticle?.title || subjectName?.trim() || "Untitled Biography";

  return (
    <div
      className="generation-workspace"
      role="alert"
      aria-live="polite"
      aria-busy={!failed}
    >
      <div className="generation-workspace-inner">
        <div
          className={`generation-progress-card ${showAdminBadge ? "generation-progress-card--admin" : ""}`}
        >
          <div className="generation-progress-hero">
            <div className="generation-loader" aria-hidden>
              {!failed && <span className="generation-loader-ring" />}
            </div>
            <div className="generation-progress-hero-text">
              <p className="generation-progress-title">
                {failed ? "Generation paused" : "Building your article"}
              </p>
              {!failed && (
                <p className="generation-progress-status">{statusLine}</p>
              )}
            </div>
          </div>

          {showAdminBadge && <p className="generation-admin-badge">Admin test mode</p>}

          {steps && steps.length > 0 && (
            <>
              <div
                className="generation-progress-bar"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Generation progress"
              >
                <div
                  className="generation-progress-bar-fill"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
                {!failed && (
                  <span className="generation-progress-bar-shimmer" aria-hidden />
                )}
              </div>
              <div className="generation-progress-meta-row">
                <span>{elapsed}s elapsed</span>
                <span>{progressPct}%</span>
              </div>

              <ol className="generation-steps-compact" aria-label="Generation steps">
                {steps.map((step) => (
                  <li
                    key={step.id}
                    className={`generation-step-pill generation-step-pill--${step.status}`}
                    title={step.label}
                  >
                    <span className="generation-step-pill-marker" aria-hidden>
                      {stepMarker(step)}
                    </span>
                    <span className="generation-step-pill-label">{step.label}</span>
                  </li>
                ))}
              </ol>

              <ol className="generation-steps-admin">
                {steps.map((step) => (
                  <li
                    key={step.id}
                    className={`generation-step-admin generation-step-admin--${step.status}`}
                  >
                    <span className="generation-step-marker" aria-hidden>
                      {stepMarker(step)}
                    </span>
                    <div className="generation-step-admin-body">
                      <span className="generation-step-label">{step.label}</span>
                      {step.detail && step.status !== "error" && (
                        <span className="generation-step-sub">{step.detail}</span>
                      )}
                      {step.error && (
                        <span className="generation-step-error-text">
                          {formatUnknownError(step.error)}
                        </span>
                      )}
                      {step.startedAt && step.endedAt && (
                        <span className="generation-step-sub tabular-nums">
                          {Math.round((step.endedAt - step.startedAt) / 1000)}s
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}

          {!failed && <p className="generation-progress-hint">{primaryHint}</p>}

          {showPhotoTimeHint && (
            <p className="generation-progress-hint generation-progress-hint--photo">
              Analyzing uploaded photos and drafting sections concurrently.
            </p>
          )}

          {showSlowHint && (
            <p className="generation-progress-hint generation-progress-hint--warn">
              Taking a bit longer than usual — try a shorter length if this exceeds 5 minutes.
            </p>
          )}

          {errorText && (
            <p className="generation-progress-failure" role="alert">
              {errorText}
            </p>
          )}

          {showAdminBadge && logs && logs.length > 0 && (
            <div className="generation-log-panel">
              <p className="generation-log-title">Run log</p>
              <ol className="generation-log-list">
                {logs.map((entry, idx) => (
                  <li
                    key={`${entry.at}-${idx}`}
                    className={`generation-log-line generation-log-line--${entry.level}`}
                  >
                    <span className="generation-log-time">
                      {entry.at.slice(11, 19)}
                    </span>
                    <span className="generation-log-step">
                      {entry.stepId ?? "run"}
                    </span>
                    <span className="generation-log-msg">{entry.message}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {canCancel && onCancel && (
            <button
              type="button"
              className="btn-secondary generation-cancel"
              onClick={onCancel}
            >
              Cancel
            </button>
          )}

          {onDismiss && (
            <button
              type="button"
              className="btn-primary generation-dismiss"
              onClick={onDismiss}
            >
              Back to editor
            </button>
          )}
        </div>

        <section
          className="generation-preview-card"
          aria-label="Live article preview"
        >
          <h2 className="generation-preview-title">{displayTitle}</h2>
          <p className="generation-preview-subtitle">
            {previewArticle?.subtitle || "From WikiMe, the personal encyclopedia"}
          </p>

          <div className="generation-preview-grid">
            <div>
              {previewArticle?.summaryLead?.length ? (
                previewArticle.summaryLead.map((paragraph, i) => (
                  <p key={i} className="wiki-paragraph">
                    {paragraph}
                  </p>
                ))
              ) : (
                <div className="space-y-3" aria-hidden>
                  <div className="generation-skeleton-line w-11/12" />
                  <div className="generation-skeleton-line w-full" />
                  <div className="generation-skeleton-line w-4/5" />
                  <div className="generation-skeleton-line w-10/12 mt-4" />
                  <div className="generation-skeleton-line w-3/4" />
                </div>
              )}

              {previewArticle?.sections?.length ? (
                previewArticle.sections.slice(0, 3).map((section) => (
                  <div key={section.id} className="generation-preview-section">
                    <h3>{section.title}</h3>
                    {section.paragraphs.slice(0, 2).map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                ))
              ) : (
                <div className="mt-8 space-y-6" aria-hidden>
                  <div>
                    <div className="generation-skeleton-line w-1/3 h-5 mb-3" />
                    <div className="generation-skeleton-line w-full mb-2" />
                    <div className="generation-skeleton-line w-5/6" />
                  </div>
                  <div>
                    <div className="generation-skeleton-line w-1/4 h-5 mb-3" />
                    <div className="generation-skeleton-line w-11/12 mb-2" />
                    <div className="generation-skeleton-line w-4/6" />
                  </div>
                </div>
              )}
            </div>

            <aside className="generation-preview-infobox" aria-hidden={!previewArticle}>
              <p className="text-center font-bold text-xs mb-2">
                {previewArticle?.infobox?.name || displayTitle}
              </p>
              {headshotUrl ? (
                <img
                  src={headshotUrl}
                  alt={displayTitle}
                  className="w-full max-h-44 object-cover rounded-sm mb-2"
                />
              ) : (
                <div className="generation-skeleton-block w-full h-36 mb-2" />
              )}
              <div className="space-y-2">
                <div className="generation-skeleton-line w-full" />
                <div className="generation-skeleton-line w-4/5" />
                <div className="generation-skeleton-line w-3/4" />
              </div>
            </aside>
          </div>
        </section>
      </div>
    </div>
  );
}
