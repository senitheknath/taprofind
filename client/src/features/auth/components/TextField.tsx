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
      <div className="ui-field-shell flex h-12 items-center gap-2.5 px-3.5">
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center text-[var(--text-icon)]"
        >
          {icon}
        </span>
        <Input
          id={id}
          data-bare-input=""
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          disabled={disabled}
          className="w-full min-w-0 border-0 bg-transparent text-[14px] text-[var(--text-body)] placeholder:text-[var(--text-muted)] outline-none shadow-none disabled:opacity-60"
        />
      </div>
    </div>
  );
}
