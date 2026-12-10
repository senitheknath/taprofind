export const MAX_QUERY_LENGTH = 100;

/**
 * Sanitizes user search input for safe offline/API querying.
 * Preserves Latin, Sinhala (including ZWJ U+200D for ligatures), and Tamil text
 * while removing control characters, HTML angle brackets, and excess whitespace.
 */
export function sanitizeQuery(rawInput: string): string {
  if (typeof rawInput !== 'string') {
    return '';
  }

  // Strip ASCII control characters (0x00-0x1F, 0x7F) and Bidi override controls
  // while keeping U+200C/U+200D needed for Sinhala/Tamil script shaping.
  const withoutControls = rawInput.replace(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g,
    ' ',
  );

  // Remove characters commonly used in HTML/markup injection
  const withoutMarkupChars = withoutControls.replace(/[<>`]/g, '');

  // Collapse consecutive whitespace and trim
  const normalized = withoutMarkupChars.replace(/\s+/g, ' ').trim();

  if (normalized.length <= MAX_QUERY_LENGTH) {
    return normalized;
  }

  return normalized.slice(0, MAX_QUERY_LENGTH).trimEnd();
}
