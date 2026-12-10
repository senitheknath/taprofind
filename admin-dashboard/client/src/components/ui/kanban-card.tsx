import type { ReactNode } from "react";
import { Flag, MoreVertical, Paperclip, Plus } from "lucide-react";
import { Badge, type BadgeTone } from "./badge";

export interface KanbanColumnProps {
  title: string;
  tone: BadgeTone;
  count: number;
  onAdd?: () => void;
  addLabel?: string;
  menuAction?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Reference Kanban Column:
 * Pastel column title pill + rounded count badge + optional "+" and "..." actions.
 */
export function KanbanColumn({
  title,
  tone,
  count,
  onAdd,
  addLabel = "Add item",
  menuAction,
  children,
  className = "",
}: KanbanColumnProps) {
  return (
    <section
      aria-label={`${title} (${count})`}
      className={`flex min-w-[272px] flex-1 flex-col rounded-[var(--radius-card)] bg-[var(--bg-surface)]/70 p-3 border border-[var(--border-subtle)] ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <Badge tone={tone} className="px-2.5 py-1 text-xs font-semibold">
            {title}
          </Badge>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--bg-subtle)] px-1.5 text-xs font-medium tabular-nums text-[var(--text-muted)]">
            {count}
          </span>
        </div>

        <div className="flex items-center gap-0.5 text-[var(--text-icon)]">
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              aria-label={addLabel}
              title={addLabel}
              className="flex size-7 cursor-pointer items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
            >
              <Plus size={15} strokeWidth={1.5} />
            </button>
          )}
          {menuAction ?? (
            <span
              aria-hidden
              className="flex size-7 items-center justify-center opacity-40"
            >
              <MoreVertical size={15} strokeWidth={1.5} />
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3">{children}</div>
    </section>
  );
}

export interface KanbanCardProps {
  title: ReactNode;
  tags?: readonly string[];
  extraTagCount?: number;
  orgName?: string;
  orgInitials?: string;
  dateText?: string;
  attachmentText?: string;
  attachmentIcon?: ReactNode;
  isDragging?: boolean;
  onClick?: () => void;
  footer?: ReactNode;
  className?: string;
}

/**
 * Reference Kanban Card:
 * White 14px-radius card with title, soft tag chips, org/author line,
 * date row with flag icon, attachment/locale chip, and smooth drag lift.
 */
export function KanbanCard({
  title,
  tags = [],
  extraTagCount = 0,
  orgName,
  orgInitials,
  dateText,
  attachmentText,
  attachmentIcon,
  isDragging = false,
  onClick,
  footer,
  className = "",
}: KanbanCardProps) {
  return (
    <div
      onClick={onClick}
      className={`animate-card-enter rounded-[var(--radius-kanban)] border bg-[var(--bg-surface)] p-4 transition-all duration-150 ${
        isDragging
          ? "rotate-[1.5deg] scale-[1.02] border-[var(--brand-300)] shadow-[var(--shadow-drag)]"
          : "border-[var(--border-subtle)] shadow-[var(--shadow-card)] hover:border-[var(--brand-tint-border)] hover:shadow-[var(--shadow-popover)]"
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      <div className="text-[15px] font-semibold leading-snug text-[var(--text-heading)]">
        {title}
      </div>

      {tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {tags.map((tag, i) => (
            <span
              key={`${tag}-${i}`}
              className="inline-flex items-center rounded-[6px] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
            >
              {tag}
            </span>
          ))}
          {extraTagCount > 0 && (
            <span className="inline-flex items-center rounded-[6px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              +{extraTagCount}
            </span>
          )}
        </div>
      )}

      {(orgName || dateText || attachmentText || footer) && (
        <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
          {orgName && (
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-body)]">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint-bg)] text-[10px] font-semibold text-[var(--brand-tint-fg)]">
                {orgInitials ?? orgName.slice(0, 2).toUpperCase()}
              </span>
              <span className="truncate">{orgName}</span>
            </div>
          )}

          {dateText && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Flag
                size={13}
                strokeWidth={1.5}
                className="shrink-0 text-[var(--text-icon)]"
              />
              <span className="truncate">{dateText}</span>
            </div>
          )}

          {attachmentText && (
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-body)]">
              <span className="shrink-0 text-[var(--text-icon)] [&>svg]:size-3">
                {attachmentIcon ?? <Paperclip size={12} strokeWidth={1.5} />}
              </span>
              <span className="truncate">{attachmentText}</span>
            </div>
          )}

          {footer}
        </div>
      )}
    </div>
  );
}
