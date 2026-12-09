export type ConfidenceLevel = 'official_confirmed' | 'secondary_source' | 'unverified';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns a validated ISO verification date ONLY when the content's confidence
 * is explicitly `official_confirmed` and the date is a valid YYYY-MM-DD value.
 */
export function isOfficiallyConfirmed(confidence: unknown): confidence is 'official_confirmed' {
  return confidence === 'official_confirmed';
}

export function getVerifiedDate(
  confidence: unknown,
  lastVerified?: string | null,
): string | undefined {
  if (!isOfficiallyConfirmed(confidence)) return undefined;
  const trimmed = (lastVerified ?? '').trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) return undefined;
  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return undefined;
  }
  return trimmed;
}

export function isIsoDateString(value?: string | null): boolean {
  if (!value) return false;
  return getVerifiedDate('official_confirmed', value) !== undefined;
}
