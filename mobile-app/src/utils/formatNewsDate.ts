import { formatString } from '@/content/format';

export interface RelativeTimeLabels {
  justNow: string;
  minutesAgo: string;
  hoursAgo: string;
  daysAgo: string;
}

/**
 * Formats an ISO-8601 timestamp into a localized relative string (e.g., "15m ago")
 * or a short calendar date for older articles. Returns null when no date exists
 * so missing publication dates are never fabricated.
 */
export function formatNewsDate(
  isoDate: string | null,
  labels: RelativeTimeLabels,
  nowMs = Date.now(),
): string | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return null;

  const diffMs = nowMs - parsed;
  if (diffMs < 0) {
    // Clock skew or timezone offset slightly in the future — show calendar date cleanly.
    return isoDate.slice(0, 10);
  }

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return labels.justNow;
  if (minutes < 60) return formatString(labels.minutesAgo, { count: minutes });

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return formatString(labels.hoursAgo, { count: hours });

  const days = Math.floor(hours / 24);
  if (days < 7) return formatString(labels.daysAgo, { count: days });

  return isoDate.slice(0, 10);
}
