import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/contexts/appContextStore";
import { Button, type ButtonVariant } from "./button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  header?: ReactNode;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
  placement?: "center" | "end" | "start";
  initialFocus?: React.RefObject<HTMLElement | null>;
  hideTitle?: boolean;
  hideClose?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  header,
  subtitle,
  children,
  maxWidth = "max-w-xl",
  placement = "center",
  initialFocus,
  hideTitle,
  hideClose,
}: DialogProps) {
  const { t } = useApp();
  const centered = placement === "center";
  const alignment = centered
    ? "items-center justify-center p-3 sm:p-6"
    : placement === "start"
      ? "justify-start"
      : "justify-end";
  const panel = centered
    ? "max-h-[min(90dvh,52rem)] rounded-[var(--radius-modal)] border shadow-[var(--shadow-popover)]"
    : "h-dvh border-x shadow-[var(--shadow-popover)]";
  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-[var(--scrim-soft)] backdrop-blur-[2px] transition-opacity duration-150" />
        <BaseDialog.Viewport className={"fixed inset-0 z-40 flex " + alignment}>
          <BaseDialog.Popup
            initialFocus={initialFocus}
            className={`flex w-full min-w-0 flex-col border-[var(--border-subtle)] bg-[var(--bg-surface)] outline-none ${panel} ${maxWidth}`}
          >
            <div
              className={
                hideTitle && hideClose
                  ? "sr-only"
                  : `flex shrink-0 ${header ? "h-16 items-center px-5" : "items-start px-6 py-4"} justify-between gap-3 border-b border-[var(--border-subtle)]`
              }
            >
              <div className="min-w-0">
                <BaseDialog.Title
                  className={
                    hideTitle || header
                      ? "sr-only"
                      : "text-base font-semibold text-[var(--text-heading)]"
                  }
                >
                  {title}
                </BaseDialog.Title>
                {header}
                {subtitle && (
                  <BaseDialog.Description className="mt-0.5 text-sm text-[var(--text-muted)]">
                    {subtitle}
                  </BaseDialog.Description>
                )}
              </div>
              {!hideClose && (
                <BaseDialog.Close
                  render={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 rounded-full p-0"
                      aria-label={t("actions.close")}
                    />
                  }
                >
                  <X size={16} strokeWidth={1.5} />
                </BaseDialog.Close>
              )}
            </div>
            <div
              className={
                hideTitle && hideClose
                  ? "min-h-0 overflow-y-auto"
                  : "min-h-0 flex-1 overflow-y-auto px-6 py-5"
              }
            >
              {children}
            </div>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export const Modal = Dialog;

export function SideDrawer(props: Omit<DialogProps, "placement" | "maxWidth">) {
  return <Dialog {...props} placement="end" maxWidth="max-w-lg" />;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  confirmVariant = "danger",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useApp();
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          {body}
        </p>
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            {cancelLabel ?? t("actions.cancel")}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
