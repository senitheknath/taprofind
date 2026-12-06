import type React from "react";
import { useApp } from "@/contexts/appContextStore";

export type BadgeTone =
  "neutral" | "primary" | "success" | "warning" | "danger" | "purple";

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral:
      "bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)]",
    primary:
      "bg-[var(--color-action-primary-soft)] text-[var(--color-action-text)] border border-transparent",
    success:
      "bg-[var(--color-semantic-success-soft)] text-[var(--color-semantic-success)] border border-transparent",
    warning:
      "bg-[var(--color-semantic-warning-soft)] text-[var(--color-semantic-warning)] border border-transparent",
    danger:
      "bg-[var(--color-semantic-danger-soft)] text-[var(--color-semantic-danger)] border border-transparent",
    purple:
      "bg-[var(--color-semantic-info-purple-soft)] text-[var(--color-semantic-info-purple)] border border-transparent",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs tabular-nums font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useApp();
  const labelMap: Record<string, { tone: BadgeTone; label: string }> = {
    published: { tone: "success", label: t("status.published") },
    approved: { tone: "primary", label: t("status.approved") },
    in_review: { tone: "purple", label: t("status.in_review") },
    draft: { tone: "warning", label: t("status.draft") },
    missing: { tone: "danger", label: t("status.missing") },
    deprecated: { tone: "neutral", label: t("status.deprecated") },
    active: { tone: "success", label: t("status.active") },
    archived: { tone: "neutral", label: t("status.archived") },
  };
  const cfg = labelMap[status] ?? { tone: "neutral", label: status };
  return (
    <Badge tone={cfg.tone} className="shrink-0 whitespace-nowrap">
      {cfg.label}
    </Badge>
  );
}
