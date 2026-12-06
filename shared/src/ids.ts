import { ulid } from 'ulid';

const ID_PREFIXES = {
  guide: 'gd_',
  step: 'st_',
  contact: 'ct_',
  agency: 'ag_',
  document: 'doc_',
  source: 'src_',
  cost: 'cost_',
  callout: 'cal_',
  media: 'med_',
  faq: 'faq_',
  activity: 'act_',
} as const;

type IdPrefixKey = keyof typeof ID_PREFIXES;

const SAFE_ID_REGEX = /^[a-z0-9_-]+$/;
const SAFE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function createId(kind: IdPrefixKey): string {
  return `${ID_PREFIXES[kind]}${ulid().toLowerCase()}`;
}

export function slugify(text: string): string {
  const normalized = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return normalized || 'untitled-guide';
}

export function normalizeNfcDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return value.normalize('NFC') as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeNfcDeep(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = normalizeNfcDeep(val);
    }
    return out as T;
  }
  return value;
}

export function isSafeIdentifier(value: string): boolean {
  return SAFE_ID_REGEX.test(value) && value.length > 0 && value.length <= 120;
}

export function isSafeSlug(value: string): boolean {
  return SAFE_SLUG_REGEX.test(value) && value.length > 0 && value.length <= 120;
}
