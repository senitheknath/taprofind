import type { LocaleCode } from './schemas/guide';

interface ParsedMoney {
  amount: string;
  currency: 'LKR';
}

interface DurationRange {
  min: string;
  max: string;
}

const ISO_DURATION_REGEX =
  /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/;

/**
 * Parses friendly currency inputs like "1,000", "Rs. 1500.5", "LKR 2,500", "free", "0"
 * into normalized `{ amount: "1000.00", currency: "LKR" }`.
 */
export function parseFriendlyAmount(input: string): ParsedMoney | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^(free|none|nil|no fee|0+)$/i.test(trimmed)) {
    return { amount: '0.00', currency: 'LKR' };
  }

  const cleaned = trimmed
    .replace(/^(lkr|rs\.?|රු\.?|ரூ\.?)\s*/i, '')
    .replace(/,/g, '')
    .trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }

  return {
    amount: num.toFixed(2),
    currency: 'LKR',
  };
}

export function formatCurrency(
  amount: string | number,
  currency = 'LKR',
  locale: LocaleCode = 'en-LK',
): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numeric)) return `${currency} ${amount}`;
  if (numeric === 0) {
    if (locale === 'si-LK') return 'නොමිලේ';
    if (locale === 'ta-LK') return 'இலவசம்';
    return 'Free (LKR 0.00)';
  }
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
  return `${currency} ${formatted}`;
}

export function isValidIsoDuration(value: string): boolean {
  if (!value || value === 'P' || value === 'PT') return false;
  if (value.endsWith('T')) return false;
  return ISO_DURATION_REGEX.test(value);
}

/**
 * Parses a single human duration like "2 weeks", "10 years", "30 mins", "1.5 hours", "P14D".
 */
export function parseDurationSingle(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  const upper = raw.toUpperCase();
  if (isValidIsoDuration(upper)) {
    return upper;
  }

  if (/^(instant|immediate|immediately|same day)$/i.test(raw)) {
    return /^same day$/i.test(raw) ? 'P1D' : 'PT0M';
  }

  const match = raw.match(
    /^(\d+(?:\.\d+)?)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mon|mons|month|months|y|yr|yrs|year|years)$/i,
  );
  if (!match) return null;

  const qty = Number(match[1]);
  if (!Number.isFinite(qty) || qty < 0) return null;

  const unit = match[2].toLowerCase();
  if (unit.startsWith('s')) {
    return `PT${Math.round(qty)}S`;
  }
  if (unit === 'm' || unit.startsWith('min')) {
    return `PT${Math.round(qty)}M`;
  }
  if (unit.startsWith('h')) {
    if (Number.isInteger(qty)) return `PT${qty}H`;
    const totalMins = Math.round(qty * 60);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 && mins > 0 ? `PT${hrs}H${mins}M` : `PT${totalMins}M`;
  }
  if (unit.startsWith('d')) {
    if (Number.isInteger(qty)) return `P${qty}D`;
    return `PT${Math.round(qty * 24)}H`;
  }
  if (unit.startsWith('w')) {
    return `P${Math.round(qty * 7)}D`;
  }
  if (unit.startsWith('mo')) {
    return `P${Math.round(qty)}M`;
  }
  if (unit.startsWith('y')) {
    return `P${Math.round(qty)}Y`;
  }
  return null;
}

/**
 * Parses friendly range strings like "3 to 14 days", "10 - 30 minutes", "2 weeks"
 * into ISO 8601 `{ min, max }`.
 */
export function parseDurationRange(input: string): DurationRange | null {
  const raw = input.trim();
  if (!raw) return null;

  // Handle "3 to 14 days" where unit is only on the second number
  const sharedUnitMatch = raw.match(
    /^(\d+(?:\.\d+)?)\s*(?:to|-|–|—)\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/i,
  );
  if (sharedUnitMatch) {
    const [, firstNum, secondNum, unit] = sharedUnitMatch;
    const min = parseDurationSingle(`${firstNum} ${unit}`);
    const max = parseDurationSingle(`${secondNum} ${unit}`);
    if (min && max) return { min, max };
  }

  // Handle "1 hour to 2 days" where both sides have units or ISO strings
  const splitMatch = raw.split(/\s+(?:to|-|–|—)\s+/i);
  if (splitMatch.length === 2) {
    const min = parseDurationSingle(splitMatch[0]);
    const max = parseDurationSingle(splitMatch[1]);
    if (min && max) return { min, max };
  }

  const single = parseDurationSingle(raw);
  if (single) {
    return { min: single, max: single };
  }
  return null;
}

export function isoDurationToMinutes(iso: string): number | null {
  const m = iso.match(ISO_DURATION_REGEX);
  if (!m) return null;
  const years = Number(m[1] || 0);
  const months = Number(m[2] || 0);
  const weeks = Number(m[3] || 0);
  const days = Number(m[4] || 0);
  const hours = Number(m[5] || 0);
  const mins = Number(m[6] || 0);
  const secs = Number(m[7] || 0);
  return (
    years * 365 * 24 * 60 +
    months * 30 * 24 * 60 +
    weeks * 7 * 24 * 60 +
    days * 24 * 60 +
    hours * 60 +
    mins +
    secs / 60
  );
}

const UNIT_LABELS: Record<
  LocaleCode,
  Record<'year' | 'month' | 'week' | 'day' | 'hour' | 'min' | 'sec', [string, string]>
> = {
  'en-LK': {
    year: ['year', 'years'],
    month: ['month', 'months'],
    week: ['week', 'weeks'],
    day: ['day', 'days'],
    hour: ['hour', 'hours'],
    min: ['min', 'mins'],
    sec: ['sec', 'secs'],
  },
  'si-LK': {
    year: ['වසර', 'වසර'],
    month: ['මාසය', 'මාස'],
    week: ['සතිය', 'සති'],
    day: ['දිනය', 'දින'],
    hour: ['පැය', 'පැය'],
    min: ['මිනිත්තු', 'මිනිත්තු'],
    sec: ['තත්පර', 'තත්පර'],
  },
  'ta-LK': {
    year: ['ஆண்டு', 'ஆண்டுகள்'],
    month: ['மாதம்', 'மாதங்கள்'],
    week: ['வாரம்', 'வாரங்கள்'],
    day: ['நாள்', 'நாட்கள்'],
    hour: ['மணி', 'மணி'],
    min: ['நிமிடம்', 'நிமிடங்கள்'],
    sec: ['வினாடி', 'வினாடிகள்'],
  },
};

export function formatIsoDuration(iso: string, locale: LocaleCode = 'en-LK'): string {
  const m = iso.match(ISO_DURATION_REGEX);
  if (!m) return iso;
  const labels = UNIT_LABELS[locale];
  const parts: string[] = [];

  const pushPart = (val: string | undefined, unit: keyof typeof labels) => {
    if (!val) return;
    const n = Number(val);
    const word = n === 1 ? labels[unit][0] : labels[unit][1];
    parts.push(`${n} ${word}`);
  };

  pushPart(m[1], 'year');
  pushPart(m[2], 'month');
  pushPart(m[3], 'week');
  pushPart(m[4], 'day');
  pushPart(m[5], 'hour');
  pushPart(m[6], 'min');
  pushPart(m[7], 'sec');

  if (parts.length === 0) return iso;
  return parts.join(' ');
}

export function formatDurationRange(
  range: DurationRange | null | undefined,
  locale: LocaleCode = 'en-LK',
): string {
  if (!range) return '';
  if (range.min === range.max) {
    return formatIsoDuration(range.min, locale);
  }
  const connector = locale === 'si-LK' ? '–' : locale === 'ta-LK' ? '–' : 'to';
  return `${formatIsoDuration(range.min, locale)} ${connector} ${formatIsoDuration(range.max, locale)}`;
}

/**
 * Validates Sri Lankan phone numbers and official government short hotlines.
 * Accepts:
 * - 4-digit SL government short codes (e.g. 1919, 119, 1990) -> 3 or 4 digits starting with 1
 * - +94 XX XXX XXXX (9 digits after +94, area/mobile code 1-9)
 * - 0XX XXX XXXX (10 digits starting with 0, second digit 1-9)
 */
export function isValidSriLankanPhone(input: string): boolean {
  const compact = input.trim().replace(/[\s\-().]/g, '');
  if (!compact) return false;
  if (/^1\d{2,3}$/.test(compact)) return true;
  if (/^\+94[1-9]\d{8}$/.test(compact)) return true;
  if (/^0[1-9]\d{8}$/.test(compact)) return true;
  return false;
}

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

const GOOGLE_MAPS_EXACT_HOSTS = new Set([
  'maps.app.goo.gl',
  'maps.google.com',
  'maps.google.lk',
]);

const GOOGLE_MAPS_PATH_HOSTS = new Set([
  'www.google.com',
  'google.com',
  'www.google.lk',
  'google.lk',
  'goo.gl',
]);

export function isSafeGoogleMapsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!isSafeHttpsUrl(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (GOOGLE_MAPS_EXACT_HOSTS.has(host)) {
      return parsed.pathname.length > 1 || parsed.search.length > 1;
    }
    if (GOOGLE_MAPS_PATH_HOSTS.has(host)) {
      return parsed.pathname === '/maps' || parsed.pathname.startsWith('/maps/');
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Sanitizes Markdown text so no raw HTML tags or dangerous javascript:/data: links survive.
 * Preserves only safe Markdown formatting (bold, italic, lists, safe links, callout blockquotes).
 */
export function sanitizeMarkdown(input: string): string {
  const normalized = input.normalize('NFC').replace(/\r\n/g, '\n');

  // Remove script/style/iframe blocks completely
  let cleaned = normalized.replace(/<(script|style|iframe)[^>]*>[\s\S]*?<\/\1>/gi, '');

  // Strip raw HTML tags while preserving plain text inside them
  cleaned = cleaned.replace(/<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s+[^>]*)?\/?>/g, '');

  // Neutralize unsafe markdown link targets like [click](javascript:alert(1))
  cleaned = cleaned.replace(
    /\[([^\]]+)\]\(((?:[^()\s]+|\([^)]*\))+)\)/g,
    (_match, label: string, href: string) => {
      const trimmedHref = href.trim();
      if (isSafeUrl(trimmedHref)) {
        return `[${label}](${trimmedHref})`;
      }
      return label;
    },
  );

  return cleaned.trim();
}
