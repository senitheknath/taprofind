import { Input } from "@/components/ui/input";
import React from "react";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon: React.ReactNode;
  autoComplete?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  icon,
  autoComplete,
  autoFocus,
  disabled,
  style,
  className = "",
}: TextFieldProps) {
  return (
    <div style={style} className={className}>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]"
      >
        {label}
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--color-text-secondary)]"
        >
          {icon}
        </span>
        <Input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          disabled={disabled}
          className="h-12 w-full rounded-md border border-[var(--color-border-control)] bg-[var(--color-bg-surface)] pr-3.5 pl-10 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-colors focus:border-[var(--color-focus)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:opacity-60"
        />
      </div>
    </div>
  );
}
