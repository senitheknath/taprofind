import type { ComponentProps } from "react";

export function Table({ className = "", ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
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
