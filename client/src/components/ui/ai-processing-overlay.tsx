import { useCallback, useEffect, useRef, useState } from "react";

export interface AiProcessingOverlayProps {
  active: boolean;
  statusText?: string;
}

/**
 * Minimal frosted-glass "AI is working" overlay:
 * - Soft backdrop blur + light brand tint
 * - One wide feathered brand-blue shadow sweep + faint white companion sweep (0.4s delay)
 * - Centered frosted glass status pill (pulsing sparkle + "Translating", no bouncing dots)
 * - Lets the current sweep complete before fading out smoothly over 400ms
 */
export function AiProcessingOverlay({
  active,
  statusText = "Translating",
}: AiProcessingOverlayProps) {
  const [rendered, setRendered] = useState(active);
  const [visible, setVisible] = useState(false);
  const awaitingFinishRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const beginFadeOut = useCallback(() => {
    awaitingFinishRef.current = false;
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setVisible(false);
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      setRendered(false);
    }, 420);
  }, []);

  useEffect(() => {
    clearTimers();
    if (active) {
      awaitingFinishRef.current = false;
      setRendered(true);
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    if (!rendered) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      beginFadeOut();
      return;
    }

    // Let the current sweep finish, then fade out over 400ms (with a safety cap)
    awaitingFinishRef.current = true;
    safetyTimerRef.current = window.setTimeout(() => {
      beginFadeOut();
    }, 3900);

    return () => clearTimers();
  }, [active, rendered, beginFadeOut, clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  if (!rendered) return null;

  return (
    <div
      className={`absolute inset-0 z-20 flex items-center justify-center overflow-hidden transition-opacity ${
        visible
          ? "pointer-events-auto opacity-100 duration-200"
          : "pointer-events-none opacity-0 duration-[400ms]"
      }`}
    >
      {/* Layer A: Frosted blur + light tint */}
      <div
        aria-hidden
        style={{
          backgroundColor: "var(--ai-overlay-tint)",
          backdropFilter: "blur(6px) saturate(1.05)",
          WebkitBackdropFilter: "blur(6px) saturate(1.05)",
        }}
        className="pointer-events-none absolute inset-0 z-0"
      />

      {/* Layer B: Soft feathered brand-blue sweep + faint white companion behind it */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        <div
          className="ai-sweep-track"
          onAnimationIteration={() => {
            if (awaitingFinishRef.current) {
              beginFadeOut();
            }
          }}
        >
          <div
            className="ai-sweep-band"
            style={{ backgroundImage: "var(--ai-sweep-shadow)" }}
          />
        </div>
        <div
          className="ai-sweep-track"
          data-sweep-companion="true"
          style={{ animationDelay: "0.4s" }}
        >
          <div
            className="ai-sweep-band"
            style={{ backgroundImage: "var(--ai-sweep-light)" }}
          />
        </div>
      </div>

      {/* Layer C: Minimal frosted glass status pill */}
      <div
        role="status"
        aria-live="polite"
        style={{
          backgroundColor: "var(--ai-pill-bg)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
        className="relative z-20 mx-4 flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-medium text-[var(--text-heading)] shadow-[var(--shadow-popover)]"
      >
        <span>{statusText}</span>
        <span aria-hidden className="inline-flex items-center gap-1.5">
          <span
            className="ai-pill-dot size-2 rounded-full"
            style={{ animationDelay: "0ms, 0ms" }}
          />
          <span
            className="ai-pill-dot size-2 rounded-full"
            style={{ animationDelay: "150ms, 300ms" }}
          />
          <span
            className="ai-pill-dot size-2 rounded-full"
            style={{ animationDelay: "300ms, 600ms" }}
          />
        </span>
      </div>
    </div>
  );
}
