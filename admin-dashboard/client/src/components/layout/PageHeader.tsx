import type { ReactNode } from "react";
import { SearchInput } from "@/components/ui/input";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  toolbar?: ReactNode;
  className?: string;
}

/**
 * Reference-style page header:
 * - Row 1: 28–32px semibold heading on the left, primary/secondary actions on the right.
 * - Row 2 (optional): Search, filter controls, dropdowns, and view toggles.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  toolbar,
  className = "",
}: PageHeaderProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="truncate text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--text-heading)] sm:text-[32px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>

      {toolbar && <div>{toolbar}</div>}
    </div>
  );
}

interface PageToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  filters?: ReactNode;
  right?: ReactNode;
  className?: string;
}

/**
 * Reference-style toolbar row under the PageHeader:
 * - Left: light-grey search input (12px radius, leading icon) + optional Filter/dropdown controls.
 * - Right: optional date/sort dropdowns and Table | Kanban segmented toggle.
 */
export function PageToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search",
  searchAriaLabel,
  filters,
  right,
  className = "",
}: PageToolbarProps) {
  return (
    <div
      className={`flex flex-col justify-between gap-3 sm:flex-row sm:flex-wrap sm:items-center ${className}`}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
        {onSearchChange !== undefined && (
          <div className="w-full min-w-0 sm:max-w-[300px]">
            <SearchInput
              value={searchValue ?? ""}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              ariaLabel={searchAriaLabel ?? searchPlaceholder}
            />
          </div>
        )}
        {filters}
      </div>

      {right && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {right}
        </div>
      )}
    </div>
  );
}
