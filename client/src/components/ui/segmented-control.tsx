import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly { id: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([next]) => {
        const selected = items.find((item) => item.id === next);
        if (selected) onChange(selected.id);
      }}
      className="inline-flex max-w-full flex-wrap gap-0.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] p-0.5"
    >
      {items.map((item) => (
        <Toggle
          value={item.id}
          key={item.id}
          className="min-h-8 cursor-pointer rounded-md px-2.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] data-pressed:bg-[var(--color-bg-surface)] data-pressed:text-[var(--color-text-primary)] data-pressed:ring-1 data-pressed:ring-[var(--color-border-subtle)]"
        >
          {item.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
