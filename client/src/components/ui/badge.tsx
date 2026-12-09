import type React from "react";
import { useApp } from "@/contexts/appContextStore";

export type BadgeTone =
  | "neutral"
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "purple";

export function Badge({
  children,
  tone = "neutral",
  pill = false,
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  pill?: boolean;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral:
      "bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]",
    primary:
      "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)] border border-transparent",
    info:
      "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)] border border-transparent",
    success:
      "bg-[var(--sem-success-bg)] text-[var(--sem-success-text)] border border-transparent",
    warning:
      "bg-[var(--sem-warning-bg)] text-[var(--sem-warning-text)] border border-transparent",
    danger:
      "bg-[var(--sem-danger-bg)] text-[var(--sem-danger-text)] border border-transparent",
    purple:
      "bg-[var(--sem-purple-bg)] text-[var(--sem-purple-text)] border border-transparent",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 ${pill ? "rounded-full px-2.5" : "rounded-[var(--radius-pill)] px-2.5"} py-0.5 text-xs font-medium tabular-nums ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useApp();
  const labelMap: Record<string, { tone: BadgeTone; label: string }> = {
    published: { tone: "success", label: t("status.published") },
    approved: { tone: "info", label: t("status.approved") },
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

export function PriorityBadge({
  priority,
  label,
}: {
  priority: "high" | "medium" | "low";
  label?: string;
}) {
  const map: Record<"high" | "medium" | "low", { tone: BadgeTone; text: string }> =
    {
      high: { tone: "danger", text: label ?? "High" },
      medium: { tone: "warning", text: label ?? "Medium" },
      low: { tone: "success", text: label ?? "Low" },
    };
  const cfg = map[priority];
  return (
    <Badge tone={cfg.tone} className="shrink-0 whitespace-nowrap">
      {cfg.text}
    </Badge>
  );
}
