import type { ComponentProps } from "react";

export function Table({ className = "", ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
      <table
        {...props}
        className={
          "ui-table w-full border-collapse text-left text-sm tabular-nums " +
          className
        }
      />
    </div>
  );
}
