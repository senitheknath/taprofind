import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

export type SortDirection = "asc" | "desc" | null;

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  sortable?: boolean;
  align?: "left" | "right" | "center";
  className?: string;
  headerClassName?: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  skeletonRows?: number;
  emptyState?: ReactNode;
  selectable?: boolean;
  selectedKeys?: ReadonlySet<string>;
  onToggleRow?: (key: string) => void;
  onToggleAll?: () => void;
  sortBy?: string;
  sortDirection?: SortDirection;
  onSort?: (columnId: string) => void;
  onRowClick?: (row: T) => void;
  className?: string;
}

/**
 * Reference Payments-style DataTable:
 * - White 16px-radius card, subtle header row, optional checkboxes & sort arrows
 * - 64px rows, 1px hairline row dividers, brand-50 hover, zero zebra stripes
 */
export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  loading = false,
  skeletonRows = 5,
  emptyState,
  selectable = false,
  selectedKeys,
  onToggleRow,
  onToggleAll,
  sortBy,
  sortDirection = null,
  onSort,
  onRowClick,
  className = "",
}: DataTableProps<T>) {
  const allSelected =
    selectable &&
    rows.length > 0 &&
    selectedKeys !== undefined &&
    rows.every((r) => selectedKeys.has(getRowKey(r)));

  const alignClass = (align?: "left" | "right" | "center") =>
    align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";

  if (!loading && rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div
      className={`overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] ${className}`}
    >
      <table className="ui-table w-full border-collapse text-left text-sm tabular-nums">
        <thead>
          <tr className="bg-[var(--bg-subtle)]/60">
            {selectable && (
              <th className="w-12 py-3.5 pl-5 pr-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => onToggleAll?.()}
                  aria-label="Select all rows"
                  className="size-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-600)]"
                />
              </th>
            )}
            {columns.map((col, idx) => {
              const isSorted = sortBy === col.id;
              const padClass =
                idx === 0 && !selectable
                  ? "pl-5 pr-4"
                  : idx === columns.length - 1
                    ? "pl-4 pr-5"
                    : "px-4";
              return (
                <th
                  key={col.id}
                  className={`py-3.5 text-[13px] font-medium text-[var(--text-muted)] ${padClass} ${alignClass(col.align)} ${col.headerClassName ?? ""}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-heading)]"
                    >
                      <span>{col.header}</span>
                      {isSorted && sortDirection === "asc" ? (
                        <ArrowUp
                          size={13}
                          strokeWidth={1.75}
                          className="text-[var(--brand-600)]"
                        />
                      ) : isSorted && sortDirection === "desc" ? (
                        <ArrowDown
                          size={13}
                          strokeWidth={1.75}
                          className="text-[var(--brand-600)]"
                        />
                      ) : (
                        <ChevronsUpDown
                          size={13}
                          strokeWidth={1.5}
                          className="opacity-60"
                        />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {loading
            ? Array.from({ length: skeletonRows }).map((_, rowIdx) => (
                <tr key={`sk-${rowIdx}`} className="h-16">
                  {selectable && (
                    <td className="py-3.5 pl-5 pr-2">
                      <div className="skeleton-shimmer size-4 rounded" />
                    </td>
                  )}
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.id}
                      className={`py-3.5 ${
                        colIdx === 0 && !selectable
                          ? "pl-5 pr-4"
                          : colIdx === columns.length - 1
                            ? "pl-4 pr-5"
                            : "px-4"
                      }`}
                    >
                      <div
                        className={`skeleton-shimmer h-4 rounded-md ${
                          colIdx === 0 ? "w-44" : "w-20"
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => {
                const key = getRowKey(row);
                const selected = selectedKeys?.has(key) ?? false;
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`h-16 transition-colors duration-150 ${
                      selected
                        ? "bg-[var(--brand-tint-bg)]"
                        : "hover:bg-[var(--bg-hover)]"
                    } ${onRowClick ? "cursor-pointer" : ""}`}
                  >
                    {selectable && (
                      <td
                        className="py-3 pl-5 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => onToggleRow?.(key)}
                          aria-label="Select row"
                          className="size-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-600)]"
                        />
                      </td>
                    )}
                    {columns.map((col, idx) => {
                      const padClass =
                        idx === 0 && !selectable
                          ? "pl-5 pr-4"
                          : idx === columns.length - 1
                            ? "pl-4 pr-5"
                            : "px-4";
                      return (
                        <td
                          key={col.id}
                          className={`py-3 align-middle text-[var(--text-body)] ${padClass} ${alignClass(col.align)} ${col.className ?? ""}`}
                        >
                          {col.render(row)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Reference Payments-style identity cell:
 * Soft circular avatar/monogram + bold title + muted secondary line.
 */
export function DataTableAvatarCell({
  title,
  subtitle,
  icon,
  initials,
  tone = "info",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  initials?: string;
  tone?: "info" | "success" | "warning" | "purple" | "neutral";
}) {
  const toneClasses = {
    info: "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)]",
    success: "bg-[var(--sem-success-bg)] text-[var(--sem-success-text)]",
    warning: "bg-[var(--sem-warning-bg)] text-[var(--sem-warning-text)]",
    purple: "bg-[var(--sem-purple-bg)] text-[var(--sem-purple-text)]",
    neutral: "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
  };
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden
        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${toneClasses[tone]}`}
      >
        {icon ?? initials ?? "•"}
      </span>
      <div className="min-w-0">
        <div className="truncate font-semibold text-[var(--text-heading)]">
          {title}
        </div>
        {subtitle && (
          <div className="truncate text-xs text-[var(--text-muted)]">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
