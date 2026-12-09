import { Input } from "@/components/ui/input";
import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon: React.ReactNode;
  showLabel: string;
  hideLabel: string;
  autoComplete?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  icon,
  showLabel,
  hideLabel,
  autoComplete = "current-password",
  disabled,
  style,
  className = "",
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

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
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          disabled={disabled}
          className="w-full min-w-0 border-0 bg-transparent text-[14px] text-[var(--text-body)] placeholder:text-[var(--text-muted)] outline-none shadow-none disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          disabled={disabled}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)] disabled:opacity-50"
        >
          {visible ? (
            <EyeOff size={16} strokeWidth={1.5} />
          ) : (
            <Eye size={16} strokeWidth={1.5} />
          )}
        </button>
      </div>
    </div>
  );
}
