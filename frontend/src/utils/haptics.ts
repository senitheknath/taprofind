/**
 * Subtle web haptic feedback helper (uses Vibration API when supported, silent no-op otherwise).
 */
function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported or blocked vibration calls.
  }
}

export const haptics = {
  selection(): void {
    vibrate(8);
  },
  light(): void {
    vibrate(10);
  },
  medium(): void {
    vibrate(18);
  },
  success(): void {
    vibrate([12, 40, 12]);
  },
  error(): void {
    vibrate([20, 40, 20]);
  },
};
