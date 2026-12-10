import { Linking } from 'react-native';

export const ALLOWED_NEWS_HOSTS = [
  'news.lk',
  'www.news.lk',
  'sinhala.news.lk',
  'tamil.news.lk',
] as const;

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const DIGITS_PATTERN = /^\d{1,3}$/;
const REJECTED_ASSET_PATTERN =
  /(?:^|[/_-])(logo|favicon|banner|advert|ads|pixel|tracker|spacer|sprite|social|facebook|twitter|whatsapp|youtube|instagram|share|icon|nav|menu|header|footer|avatar|default-thumb|placeholder)(?:[._/-]|$)/i;
const IMAGE_EXTENSION_PATTERN = /\.(?:jpe?g|png|webp|gif)(?:[?#]|$)/i;

function isIpv4Literal(host: string): boolean {
  const parts = host.split('.');
  return parts.length === 4 && parts.every((part) => DIGITS_PATTERN.test(part));
}

export function isAllowedNewsHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (!host || host.endsWith('.') || host.includes('..')) return false;
  if (host === 'localhost' || host.endsWith('.local') || host.includes('[') || isIpv4Literal(host)) {
    return false;
  }
  return ALLOWED_NEWS_HOSTS.some((allowed) => host === allowed);
}

export function resolveRelativeNewsUrl(rawUrl: string, baseUrl: string): string | null {
  if (typeof rawUrl !== 'string' || CONTROL_CHAR_PATTERN.test(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol === 'http:' && isAllowedNewsHost(resolved.hostname)) {
      resolved.protocol = 'https:';
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

export function validateNewsArticleUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== 'string' || CONTROL_CHAR_PATTERN.test(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;
  if (!isAllowedNewsHost(parsed.hostname)) return null;

  parsed.hash = '';
  return parsed.toString();
}

export function isRejectedAssetUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (lower.endsWith('.svg') || lower.endsWith('.ico')) return true;
  if (REJECTED_ASSET_PATTERN.test(lower)) return true;
  return false;
}

export function validateNewsImageUrl(rawUrl: string, baseUrl?: string): string | null {
  const candidate = baseUrl ? resolveRelativeNewsUrl(rawUrl, baseUrl) : rawUrl.trim();
  if (!candidate || CONTROL_CHAR_PATTERN.test(candidate)) return null;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;
  if (!isAllowedNewsHost(parsed.hostname)) return null;
  if (isRejectedAssetUrl(parsed.pathname)) return null;
  if (!IMAGE_EXTENSION_PATTERN.test(parsed.pathname) && !parsed.pathname.includes('/images/')) {
    return null;
  }

  return parsed.toString();
}

/**
 * Opens a verified official News.lk URL in the device browser.
 * Never opens non-HTTPS or non-News.lk destinations.
 */
export async function safeOpenNewsUrl(rawUrl: string): Promise<boolean> {
  const normalized = validateNewsArticleUrl(rawUrl);
  if (!normalized) return false;
  try {
    const supported = await Linking.canOpenURL(normalized);
    if (!supported) return false;
    await Linking.openURL(normalized);
    return true;
  } catch {
    return false;
  }
}
