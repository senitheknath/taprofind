import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";

export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "danger-ghost" | "success";

type ButtonProps = ComponentProps<typeof BaseButton> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
};

const brandFill =
  "border-[var(--color-border-primary)] bg-[var(--color-action-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-action-primary-hover)]";

const variants: Record<ButtonVariant, string> = {
  primary: brandFill,
  secondary:
    "border-[var(--color-border-control)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-subtle)]",
  ghost:
    "border-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-active-nav)] hover:text-[var(--color-text-primary)]",
  danger:
    "border-[var(--color-border-control)] bg-[var(--color-inverse-surface)] text-[var(--color-on-inverse)] hover:bg-[var(--color-action-primary-hover)] hover:text-[var(--color-on-primary)]",
  "danger-ghost":
    "border-transparent text-[var(--color-semantic-danger)] hover:bg-[var(--color-semantic-danger-soft)]",
  success: brandFill,
};

const sizes = {
  sm: "min-h-8 px-2.5 py-1.5 text-sm",
  md: "min-h-9 px-3 py-1.5 text-sm",
  lg: "min-h-11 px-4 py-2 text-sm",
};

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const base = `inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0 ${sizes[size]} ${variants[variant]}`;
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
