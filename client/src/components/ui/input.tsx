import { Input as BaseInput } from "@base-ui/react/input";
import { Search, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { BARE_INPUT_CLASS, INPUT_CLASS } from "./fieldStyles";

type InputProps = ComponentProps<typeof BaseInput> & {
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
  wrapperClassName?: string;
};

export function Input({
  className,
  leadingIcon,
  trailing,
  wrapperClassName = "",
  ...props
}: InputProps) {
  if (!leadingIcon && !trailing) {
    return <BaseInput {...props} className={className ?? INPUT_CLASS} />;
  }
  return (
    <div
      className={`ui-field-shell flex min-h-10 w-full min-w-0 items-center gap-2.5 px-3.5 ${wrapperClassName}`}
    >
      {leadingIcon && (
        <span
          aria-hidden
          className="inline-flex shrink-0 items-center text-[var(--text-icon)] [&>svg]:size-4"
        >
          {leadingIcon}
        </span>
      )}
      <BaseInput
        {...props}
        data-bare-input=""
        className={
          typeof className === "function"
            ? (state) => `${BARE_INPUT_CLASS} ${className(state) ?? ""}`.trim()
            : `${BARE_INPUT_CLASS} ${className ?? ""}`.trim()
        }
      />
      {trailing && (
        <span className="inline-flex shrink-0 items-center">{trailing}</span>
      )}
    </div>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Standard single-border SearchInput:
 * Focus ring lives exclusively on the wrapper (.ui-field-shell);
 * the inner <input> is borderless, ring-less, and transparent.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  ariaLabel,
  className = "",
}: SearchInputProps) {
  return (
    <Input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel ?? placeholder}
      leadingIcon={<Search size={16} strokeWidth={1.5} />}
      trailing={
        value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="flex size-6 cursor-pointer items-center justify-center rounded-[6px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        ) : undefined
      }
      wrapperClassName={className}
    />
  );
}
