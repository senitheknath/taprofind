import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  fullWidth = false,
  className = "",
}: {
  items: readonly { id: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([next]) => {
        const selected = items.find((item) => item.id === next);
        if (selected) onChange(selected.id);
      }}
      className={`inline-flex ${fullWidth ? "w-full" : "max-w-full"} flex-wrap gap-1 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 ${className}`}
    >
      {items.map((item) => (
        <Toggle
          value={item.id}
          key={item.id}
          className={`${fullWidth ? "flex-1 justify-center" : ""} inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-pill)] px-3 text-xs font-medium text-[var(--text-muted)] transition-all duration-150 hover:text-[var(--text-heading)] data-pressed:bg-[var(--bg-surface)] data-pressed:text-[var(--text-heading)] data-pressed:shadow-[var(--shadow-control)]`}
        >
          {item.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export const Tabs = SegmentedControl;
