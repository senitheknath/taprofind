export const ALLOWED_MEDIA_DOMAINS = [
  'taprofind-citizen.web.app',
  'taprofind-citizen.firebaseapp.com',
  'taprofind-web.web.app',
  'taprofind-web.firebaseapp.com',
  'gov.lk',
] as const;

export interface SafeMediaCheckResult {
  allowed: boolean;
  normalizedUrl: string | null;
  reason?: string;
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const DIGITS_PATTERN = /^\d{1,3}$/;

function isIpv4Literal(host: string): boolean {
  const parts = host.split('.');
  return parts.length === 4 && parts.every((part) => DIGITS_PATTERN.test(part));
}

export function isAllowedMediaDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (!host || host.endsWith('.') || host.includes('..')) return false;
  if (host === 'localhost' || host.endsWith('.local') || host.includes('[') || isIpv4Literal(host)) {
    return false;
  }
  return ALLOWED_MEDIA_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/**
 * Validates external guide media URLs strictly before rendering in `<Image>`.
 * Enforces HTTPS, rejects embedded credentials, malformed/control-character URLs,
 * non-standard ports, and any host outside the reviewed Taprofind/gov.lk allowlist.
 */
export function validateMediaUrl(rawUrl: string): SafeMediaCheckResult {
  if (typeof rawUrl !== 'string') {
    return { allowed: false, normalizedUrl: null, reason: 'Invalid URL type' };
  }
  if (CONTROL_CHAR_PATTERN.test(rawUrl)) {
    return { allowed: false, normalizedUrl: null, reason: 'Control characters disallowed' };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { allowed: false, normalizedUrl: null, reason: 'Empty URL' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { allowed: false, normalizedUrl: null, reason: 'Malformed URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { allowed: false, normalizedUrl: null, reason: 'HTTPS required' };
  }
  if (parsed.username || parsed.password) {
    return { allowed: false, normalizedUrl: null, reason: 'Embedded credentials disallowed' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { allowed: false, normalizedUrl: null, reason: 'Non-standard port disallowed' };
  }
  if (!isAllowedMediaDomain(parsed.hostname)) {
    return { allowed: false, normalizedUrl: null, reason: 'Media host not in trusted allowlist' };
  }

  return { allowed: true, normalizedUrl: parsed.toString() };
}
