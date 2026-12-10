import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { Button, StatusBadge } from "@/components/common/UiPrimitives";
import { type TranslationKey } from "@/i18n/translations";

import type { GuideEditorModel } from "./types";

function formatRelativeSeconds(
  savedAtMs: number | null,
  nowMs: number,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
): string {
  if (!savedAtMs) return "";
  const diff = Math.max(0, Math.round((nowMs - savedAtMs) / 1000));
  if (diff < 5) return t("states.savedJustNow");
  if (diff < 60) return t("states.savedAgoSec", { count: diff });
  const mins = Math.floor(diff / 60);
  return t("states.savedAgoMin", { count: mins });
}

export function GuideToolbar({
  t,
  guide,
  dirty,
  autoSavePaused,
  isOnline,
  saving,
  lastSavedAt,
  nowTick,
  performSave,
  handleWorkflowTransition,
  permissions,
}: Pick<
  GuideEditorModel,
  | "t"
  | "guide"
  | "dirty"
  | "autoSavePaused"
  | "isOnline"
  | "saving"
  | "lastSavedAt"
  | "nowTick"
  | "performSave"
  | "handleWorkflowTransition"
  | "permissions"
>) {
  const enLoc = guide.locales["en-LK"];

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/guides"
          aria-label={t("nav.guides")}
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          {t("nav.guides")}
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold text-[var(--text-heading)]">
              {enLoc.title || t("editor.untitled")}
            </h1>
            <StatusBadge status={guide.lifecycle.status} />
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {saving
              ? t("states.saving")
              : dirty
                ? guide.lifecycle.status === "published" ||
                  autoSavePaused ||
                  !isOnline
                  ? t("states.unsavedPublished")
                  : t("states.unsavedAuto")
                : formatRelativeSeconds(lastSavedAt, nowTick, t) ||
                  t("states.upToDate")}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void performSave()}
          disabled={saving || !dirty || !isOnline}
        >
          <Save size={16} strokeWidth={1.5} />
          {saving
            ? t("states.saving")
            : guide.lifecycle.status === "draft"
              ? t("actions.saveDraft")
              : t("actions.saveGuide")}
        </Button>

        {guide.lifecycle.status === "draft" && (
          <Button
            size="sm"
            variant="primary"
            disabled={saving || !isOnline}
            onClick={() => void handleWorkflowTransition("submit")}
          >
            {t("actions.submitGuide")}
          </Button>
        )}

        {guide.lifecycle.status === "in_review" && (
          <>
            <Button
              size="sm"
              variant="secondary"
              disabled={saving || !isOnline}
              onClick={() => void handleWorkflowTransition("draft")}
            >
              {t("actions.requestChanges")}
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={saving || !isOnline || !permissions.canApprove}
              onClick={() => void handleWorkflowTransition("approve")}
            >
              <CheckCircle2 size={16} strokeWidth={1.5} />
              {t("actions.approveGuide")}
            </Button>
          </>
        )}

        {(guide.lifecycle.status === "approved" ||
          guide.lifecycle.status === "published") && (
          <Button
            size="sm"
            variant="success"
            disabled={saving || !isOnline || !permissions.canPublish}
            onClick={() => void handleWorkflowTransition("publish")}
          >
            {guide.lifecycle.status === "published"
              ? t("actions.republish")
              : t("actions.publishGuide")}
          </Button>
        )}
      </div>
    </header>
  );
}
