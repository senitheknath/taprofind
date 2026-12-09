import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";

export type ButtonVariant =
  | "primary"
  | "solid"
  | "secondary"
  | "ghost"
  | "danger"
  | "danger-ghost"
  | "success";

type ButtonProps = ComponentProps<typeof BaseButton> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
};

const variants: Record<ButtonVariant, string> = {
  // Soft Taprofind brand-200 primary button (replaces reference soft amber CTA)
  primary:
    "border-transparent bg-[var(--action-soft-bg)] text-[var(--action-soft-text)] font-semibold hover:bg-[var(--action-soft-hover)]",
  // Solid #00629B reserved for the single most important action in a modal or form
  solid:
    "border-transparent bg-[var(--action-solid-bg)] text-[var(--action-solid-text)] font-semibold shadow-[var(--shadow-control)] hover:bg-[var(--action-solid-hover)]",
  secondary:
    "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-body)] shadow-[var(--shadow-control)] hover:border-[var(--brand-tint-border)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]",
  ghost:
    "border-transparent bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]",
  danger:
    "border-[var(--sem-danger-text)]/20 bg-[var(--sem-danger-bg)] text-[var(--sem-danger-text)] font-semibold hover:bg-[var(--sem-danger-text)] hover:text-[var(--action-solid-text)]",
  "danger-ghost":
    "border-transparent bg-transparent text-[var(--sem-danger-text)] hover:bg-[var(--sem-danger-bg)]",
  success:
    "border-transparent bg-[var(--sem-success-bg)] text-[var(--sem-success-text)] font-semibold hover:brightness-95",
};

const sizes = {
  sm: "min-h-8 px-3 py-1.5 text-xs",
  md: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-11 px-5 py-2.5 text-sm",
};

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const base = `inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-button)] border font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0 ${sizes[size]} ${variants[variant]}`;
  return (
    <BaseButton
      {...props}
      type={type}
      className={(state) =>
        [base, typeof className === "function" ? className(state) : className]
          .filter(Boolean)
          .join(" ")
      }
    />
  );
}
