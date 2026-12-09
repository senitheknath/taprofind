/* Shared exports keep feature components independent of their primitive implementation. */
import type React from "react";

export { Button, type ButtonVariant } from "@/components/ui/button";
export {
  Badge,
  PriorityBadge,
  StatusBadge,
  type BadgeTone,
} from "@/components/ui/badge";
export { Modal, SideDrawer, ConfirmDialog } from "@/components/ui/dialog";
export {
  BARE_INPUT_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from "@/components/ui/fieldStyles";
export { Input, SearchInput } from "@/components/ui/input";
export { SegmentedControl, Tabs } from "@/components/ui/segmented-control";
export { StatCard, type StatCardProps } from "@/components/ui/stat-card";
export {
  DataTable,
  DataTableAvatarCell,
  type DataTableColumn,
  type SortDirection,
} from "@/components/ui/data-table";
export {
  KanbanCard,
  KanbanColumn,
  type KanbanCardProps,
  type KanbanColumnProps,
} from "@/components/ui/kanban-card";
export { ToastViewport } from "@/components/ui/toast";
export {
  RoundedBarChart,
  SemiCircleGauge,
  type BarChartDatum,
  type GaugeSegment,
} from "@/components/ui/charts";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-[10px] ${className}`} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center shadow-[var(--shadow-card)]">
      {icon && (
        <div className="mb-3 flex size-12 items-center justify-center rounded-[12px] bg-[var(--brand-tint-subtle)] text-[var(--brand-tint-fg)] [&>svg]:size-5">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--text-heading)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--text-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
