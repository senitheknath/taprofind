import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from "lucide-react";
import {
  useApp,
  type ToastItem,
  type ToastTone,
} from "@/contexts/appContextStore";

const TONE_VARS: Record<ToastTone, { bg: string; fg: string }> = {
  success: { bg: "var(--toast-success-bg)", fg: "var(--toast-success-fg)" },
  error: { bg: "var(--toast-error-bg)", fg: "var(--toast-error-fg)" },
  warning: { bg: "var(--toast-warning-bg)", fg: "var(--toast-warning-fg)" },
  info: { bg: "var(--toast-info-bg)", fg: "var(--toast-info-fg)" },
  loading: { bg: "var(--toast-loading-bg)", fg: "var(--toast-loading-fg)" },
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case "success":
      return <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden />;
    case "error":
      return <AlertCircle size={16} strokeWidth={1.5} aria-hidden />;
    case "warning":
      return <AlertTriangle size={16} strokeWidth={1.5} aria-hidden />;
    case "loading":
      return (
        <Loader2
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className="animate-spin"
        />
      );
    case "info":
    default:
      return <Info size={16} strokeWidth={1.5} aria-hidden />;
  }
}

function getAutoDismissMs(toast: ToastItem): number | null {
  // Errors and loading indicators stay until closed or updated
  if (toast.tone === "error" || toast.tone === "loading") return null;
  if (toast.actionLabel) return 6000;
  return 4000;
}

interface ToastCardProps {
  toast: ToastItem;
  isOlder: boolean;
  stackExpanded: boolean;
  onDismiss: (id: string) => void;
  dismissLabel: string;
}

function ToastCard({
  toast,
  isOlder,
  stackExpanded,
  onDismiss,
  dismissLabel,
}: ToastCardProps) {
  const durationMs = getAutoDismissMs(toast);
  const [exiting, setExiting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);

  const remainingRef = useRef<number>(durationMs ?? 0);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const triggerDismiss = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    exitTimerRef.current = window.setTimeout(() => {
      onDismiss(toast.id);
    }, 180);
  }, [exiting, onDismiss, toast.id]);

  // Auto-dismiss timer with pause/resume on hover or keyboard focus
  useEffect(() => {
    if (durationMs === null || exiting) return;
    if (paused) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      triggerDismiss();
    }, remainingRef.current);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [durationMs, paused, exiting, triggerDismiss]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (exitTimerRef.current !== null)
        window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const dx = (e.touches[0]?.clientX ?? 0) - touchStartXRef.current;
    if (dx > 0) setDragX(dx);
  };

  const handleTouchEnd = () => {
    touchStartXRef.current = null;
    if (dragX > 72) {
      triggerDismiss();
    } else {
      setDragX(0);
      setPaused(false);
    }
  };

  const vars = TONE_VARS[toast.tone];
  const isAlert = toast.tone === "error";

  return (
    <div
      role={isAlert ? "alert" : "status"}
      aria-live={isAlert ? "assertive" : "polite"}
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        backgroundColor: "var(--toast-bg)",
        borderColor: "var(--toast-border)",
        boxShadow: "var(--toast-shadow)",
        transform: dragX > 0 ? `translateX(${dragX}px)` : undefined,
        opacity: dragX > 0 ? Math.max(0.25, 1 - dragX / 220) : undefined,
      }}
      className={`group relative flex w-full min-w-0 items-start gap-3 overflow-hidden rounded-[16px] border px-4 py-[14px] transition-[transform,opacity] duration-200 sm:min-w-[340px] sm:max-w-[420px] ${
        exiting ? "toast-exit" : "toast-enter"
      } ${
        isOlder && !stackExpanded
          ? "scale-[0.96] opacity-80"
          : "scale-100 opacity-100"
      }`}
    >
      {/* 32px circular pastel semantic icon badge */}
      <span
        style={{ backgroundColor: vars.bg, color: vars.fg }}
        className="flex size-8 shrink-0 items-center justify-center rounded-full"
      >
        <ToastIcon tone={toast.tone} />
      </span>

      {/* Title + muted description + optional soft action button */}
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[14px] font-semibold leading-snug text-[var(--toast-title)]">
          {toast.title}
        </p>
        {toast.message && (
          <p className="mt-0.5 line-clamp-2 text-[13px] font-normal leading-snug text-[var(--toast-desc)]">
            {toast.message}
          </p>
        )}
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              triggerDismiss();
            }}
            className="mt-2 inline-flex cursor-pointer items-center rounded-[8px] bg-[var(--toast-action-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--toast-action-fg)] transition-colors duration-150 hover:bg-[var(--toast-action-hover-bg)]"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>

      {/* 28px ghost close button (always visible on touch; hover/focus on desktop) */}
      <button
        type="button"
        onClick={triggerDismiss}
        aria-label={dismissLabel}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--toast-close-fg)] opacity-100 transition-[opacity,background-color,color] duration-150 hover:bg-[var(--toast-close-hover-bg)] hover:text-[var(--toast-close-hover-fg)] focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      >
        <X size={16} strokeWidth={1.5} aria-hidden />
      </button>

      {/* Subtle 2px auto-dismiss progress line at the bottom, paused on hover/focus */}
      {durationMs !== null && !exiting && (
        <span
          aria-hidden
          style={{
            backgroundColor: vars.fg,
            animationDuration: `${durationMs}ms`,
            animationPlayState: paused ? "paused" : "running",
          }}
          className="toast-progress-bar pointer-events-none absolute inset-x-0 bottom-0 h-[2px] opacity-30"
        />
      )}
    </div>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast, t } = useApp();
  const [stackExpanded, setStackExpanded] = useState(false);

  if (toasts.length === 0) return null;

  const visible = toasts.slice(-3);

  return (
    <div
      onMouseEnter={() => setStackExpanded(true)}
      onMouseLeave={() => setStackExpanded(false)}
      onFocusCapture={() => setStackExpanded(true)}
      onBlurCapture={() => setStackExpanded(false)}
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      {visible.map((toast, idx) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastCard
            toast={toast}
            isOlder={idx < visible.length - 1}
            stackExpanded={stackExpanded}
            onDismiss={dismissToast}
            dismissLabel={t("actions.dismiss")}
          />
        </div>
      ))}
    </div>
  );
}
