/* Shared exports keep feature components independent of their primitive implementation. */
import type React from "react";
import { X } from "lucide-react";
import { useApp } from "@/contexts/appContextStore";

export { Button } from "@/components/ui/button";
export { Badge, StatusBadge, type BadgeTone } from "@/components/ui/badge";
export { Modal, SideDrawer, ConfirmDialog } from "@/components/ui/dialog";
export { INPUT_CLASS, LABEL_CLASS } from "@/components/ui/fieldStyles";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] ${className}`}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-secondary)]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast, t } = useApp();
  if (toasts.length === 0) return null;

  const toneStyles = {
    success:
      "border-[var(--color-semantic-success)] bg-[var(--color-bg-surface)]",
    warning:
      "border-[var(--color-semantic-warning)] bg-[var(--color-bg-surface)]",
    error: "border-[var(--color-semantic-danger)] bg-[var(--color-bg-surface)]",
    info: "border-[var(--color-action-primary)] bg-[var(--color-bg-surface)]",
  };

  return (
    <div
      className="fixed right-3 bottom-3 z-50 flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] p-3.5  ${toneStyles[toast.tone]}`}
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">
              {toast.title}
            </p>
            {toast.message && (
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                {toast.message}
              </p>
            )}
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="mt-1.5 text-xs font-semibold text-[var(--color-text-link)] underline cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label={t("actions.dismiss")}
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
      ))}
    </div>
  );
}
