import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export type StatDeltaTone = "positive" | "negative" | "neutral" | "info";

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  delta?: {
    text: string;
    tone?: StatDeltaTone;
    direction?: "up" | "down" | "none";
  };
  footer?: ReactNode;
  loading?: boolean;
  delayMs?: number;
  className?: string;
}

const deltaToneClasses: Record<StatDeltaTone, string> = {
  positive: "bg-[var(--sem-success-bg)] text-[var(--sem-success-text)]",
  negative: "bg-[var(--sem-danger-bg)] text-[var(--sem-danger-text)]",
  info: "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)]",
  neutral: "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
};

/**
 * Reference-style KPI Stat Card:
 * White 16px-radius card, small muted icon + label on top,
 * large 36px medium KPI value with a pastel delta pill beside it.
 */
export function StatCard({
  label,
  value,
  icon,
  delta,
  footer,
  loading = false,
  delayMs = 0,
  className = "",
}: StatCardProps) {
  return (
    <div
      style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
      className={`animate-card-enter flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-150 hover:border-[var(--brand-tint-border)] ${className}`}
    >
      <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-muted)]">
        {icon && (
          <span
            aria-hidden
            className="inline-flex shrink-0 items-center text-[var(--text-icon)] [&>svg]:size-4"
          >
            {icon}
          </span>
        )}
        <span className="truncate">{label}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
        {loading ? (
          <div className="skeleton-shimmer h-9 w-20 rounded-[10px]" />
        ) : (
          <span className="text-[36px] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--text-heading)]">
            {value}
          </span>
        )}

        {!loading && delta && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
              deltaToneClasses[delta.tone ?? "neutral"]
            }`}
          >
            <span>{delta.text}</span>
            {delta.direction === "up" && (
              <ArrowUpRight size={12} strokeWidth={2} aria-hidden />
            )}
            {delta.direction === "down" && (
              <ArrowDownRight size={12} strokeWidth={2} aria-hidden />
            )}
          </span>
        )}
      </div>

      {footer && (
        <div className="mt-2.5 text-xs text-[var(--text-muted)]">{footer}</div>
      )}
    </div>
  );
}
