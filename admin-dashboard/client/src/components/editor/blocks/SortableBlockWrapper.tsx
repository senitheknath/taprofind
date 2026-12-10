import type { ReactNode } from "react";
import { GripVertical, Trash2 } from "lucide-react";
import type { BlockKind } from "@shared/index";
import { Badge } from "@/components/common/UiPrimitives";
import { useSortableBlockWrapper } from "@/hooks/useSortableBlockWrapper";

interface SortableBlockWrapperProps {
  sortableId: string;
  kind: BlockKind;
  refId: string;
  stepOrder?: number;
  draggable?: boolean;
  active: boolean;
  onFocusBlock: () => void;
  onDelete: () => void;
  children: ReactNode;
}

export function SortableBlockWrapper({
  sortableId,
  kind,
  refId,
  stepOrder,
  draggable = true,
  active,
  onFocusBlock,
  onDelete,
  children,
}: SortableBlockWrapperProps) {
  const { t, attributes, listeners, setNodeRef, style, blockLabel } =
    useSortableBlockWrapper({
      sortableId,
      kind,
      stepOrder,
      draggable,
    });

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-block-id={refId}
      onClick={onFocusBlock}
      className={`rounded-[14px] border bg-[var(--color-bg-surface)] transition-all ${
        active
          ? "border-[var(--color-action-primary)] ring-2 ring-[var(--color-action-primary-soft)]"
          : "border-[var(--color-border-subtle)]"
      }`}
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]/70 px-3 py-2 rounded-t-[14px]">
        <div className="flex items-center gap-2">
          {draggable && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`${t("editor.dragBlock")} ${blockLabel}`}
              className="rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)] cursor-grab active:cursor-grabbing"
            >
              <GripVertical size={16} strokeWidth={1.75} />
            </button>
          )}
          <Badge
            tone={
              kind === "step"
                ? "primary"
                : kind === "callout"
                  ? "warning"
                  : "neutral"
            }
          >
            {blockLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            aria-label={`${t("actions.remove")} ${blockLabel}`}
            className="rounded-lg p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-semantic-danger-soft)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
          >
            <Trash2 size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4">{children}</div>
    </div>
  );
}
