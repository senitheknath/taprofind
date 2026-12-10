import { Linking } from 'react-native';

export const ALLOWED_OFFICIAL_DOMAINS = [
  'immigration.gov.lk',
  'rgd.gov.lk',
  'drp.gov.lk',
  'gov.lk',
] as const;

export interface SafeUrlCheckResult {
  allowed: boolean;
  normalizedUrl: string | null;
  reason?: string;
}

export function isAllowedDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (!host) {
    return false;
  }
  return ALLOWED_OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function validateExternalUrl(rawUrl: string): SafeUrlCheckResult {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { allowed: false, normalizedUrl: null, reason: 'Empty URL' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { allowed: false, normalizedUrl: null, reason: 'Malformed URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { allowed: false, normalizedUrl: null, reason: 'HTTPS required' };
  }

  if (parsed.username || parsed.password) {
    return {
      allowed: false,
      normalizedUrl: null,
      reason: 'Embedded credentials disallowed',
    };
  }

  if (!isAllowedDomain(parsed.hostname)) {
    return {
      allowed: false,
      normalizedUrl: null,
      reason: 'Domain not in official allowlist',
    };
  }

  return { allowed: true, normalizedUrl: parsed.toString() };
}

/**
 * Opens an external official government URL only after validating HTTPS scheme
 * and official allowlisted domain. Never constructs URLs from raw user input.
 */
export async function safeOpenUrl(rawUrl: string): Promise<boolean> {
  const check = validateExternalUrl(rawUrl);
  if (!check.allowed || !check.normalizedUrl) {
    return false;
  }

  try {
    const supported = await Linking.canOpenURL(check.normalizedUrl);
    if (!supported) {
      return false;
    }
    await Linking.openURL(check.normalizedUrl);
    return true;
  } catch {
    return false;
  }
}
