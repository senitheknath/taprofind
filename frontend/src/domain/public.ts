import { z } from 'zod';

export const languageSchema = z.enum(['en', 'si', 'ta']);
export const idSchema = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,95}$/);
const text = (max: number) => z.string().max(max);
const localized = z.object({ en: text(600), si: text(600), ta: text(600) }).strict();
const httpsUrl = z.string().max(2048).refine((value) => {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
});
const counts = z.object({ en: z.number().int().nonnegative(), si: z.number().int().nonnegative(), ta: z.number().int().nonnegative() }).strict();
export const bootstrapSchema = z.object({
  schemaVersion: z.literal(1), contentVersion: text(96), updatedAt: z.string().datetime(),
  categories: z.array(z.object({
    id: idSchema, name: localized, fullTitle: localized, guideCounts: counts,
    iconName: z.enum(['FileText', 'Globe', 'Scale', 'Phone', 'Database', 'MapPin']),
    featured: z.boolean(), subFilters: z.array(z.object({ id: idSchema, label: localized }).strict()).max(20),
  }).strict()).max(32),
  lifeEvents: z.array(z.object({ id: idSchema, label: localized, query: localized }).strict()).max(20),
  emergencyNumbers: z.array(z.object({
    id: idSchema, number: z.string().regex(/^[+0-9 ()-]{2,32}$/), label: localized,
    variant: z.enum(['ambulance', 'disaster', 'police']), iconName: z.enum(['Phone', 'Alert', 'Shield']),
  }).strict()).max(10),
  suggestedSearches: z.array(z.object({ id: idSchema, label: localized, query: localized }).strict()).max(10),
}).strict();

export const catalogSchema = z.object({
  catalogId: idSchema, serviceId: idSchema, slug: idSchema, locale: languageSchema,
  kind: z.enum(['guide', 'form', 'gazette']), action: text(32), categoryId: idSchema,
  subCategoryTag: text(64), title: text(200).min(1), summary: text(600), agencyName: text(160),
  sourceDomain: text(253), sourceUrl: httpsUrl, lastVerified: z.string().refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value)),
  confidence: z.enum(['official_confirmed', 'secondary_source', 'unverified']),
  sortTitle: text(200), searchKeys: z.array(text(100)).max(128),
  visibility: z.literal('published'), sourceVersion: z.number().int().positive(),
}).strict();
export const blockSchema = z.object({
  id: idSchema, kind: z.enum(['step', 'document', 'fee', 'callout', 'contact', 'media', 'faq']),
  title: text(200), body: text(6000), url: httpsUrl,
  warnings: z.array(text(600)).max(10), phone: text(80), imageUrl: httpsUrl, alt: text(600),
}).strict();
export const guideSchema = z.object({
  catalog: catalogSchema,
  catalogId: idSchema, serviceId: idSchema, slug: idSchema, locale: languageSchema,
  visibility: z.literal('published'), sourceVersion: z.number().int().positive(),
  title: text(200).min(1), summary: text(600), eligibility: z.array(text(600)).max(30),
  outcome: text(2000), processingTime: text(160), lastVerified: text(10),
  confidence: z.enum(['official_confirmed', 'secondary_source', 'unverified']),
  blocks: z.array(blockSchema).max(100),
  sources: z.array(z.object({ title: text(200), url: httpsUrl }).strict()).max(20),
  relatedCatalogIds: z.array(idSchema).max(20),
}).strict().refine((value) => JSON.stringify(value).length <= 16384, 'Guide is too large');
export const profileSchema = z.object({
  preferredLanguage: languageSchema,
  savedCount: z.number().int().nonnegative().max(100000).optional(),
  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();
export const savedSchema = z.object({
  catalogId: idSchema, locale: languageSchema, sourceVersion: z.number().int().positive(),
  kind: z.enum(['guide', 'form', 'gazette']), categoryId: idSchema,
  title: text(200), summary: text(600), agencyName: text(160),
  sourceDomain: text(253), sourceUrl: httpsUrl, lastVerified: text(10), savedAt: z.unknown(),
}).strict();
export const feedbackInputSchema = z.object({
  kind: z.enum(['feedback', 'content_issue']), serviceId: z.union([idSchema, z.literal('')]),
  message: z.string().trim().min(10).max(2000),
}).strict();
const optionalLocalized = z.object({
  en: text(600).default(''),
  si: text(600).default(''),
  ta: text(600).default(''),
});
export const contactGeoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export const contactSchema = z.object({
  id: idSchema,
  type: text(40).default('phone'),
  agency_id: text(96).nullable().default(''),
  label: optionalLocalized,
  value: text(200).default(''),
  hours: text(200).default(''),
  address: optionalLocalized.optional(),
  geo: contactGeoSchema.nullable().optional(),
  maps_url: text(2048).default(''),
  status: z.literal('active'),
  last_verified: text(32).default(''),
});
export const agencySchema = z.object({
  id: idSchema,
  name: optionalLocalized,
  website: text(2048).default(''),
  hotline: text(80).default(''),
  email: text(200).default(''),
  hours: text(200).default(''),
  address: optionalLocalized.optional(),
  geo: contactGeoSchema.nullable().optional(),
  maps_url: text(2048).default(''),
  status: z.literal('active'),
});
export type Bootstrap = z.infer<typeof bootstrapSchema>;
export type CatalogEntry = z.infer<typeof catalogSchema>;
export type GuideDetail = z.infer<typeof guideSchema>;
export type SavedEntry = z.infer<typeof savedSchema>;
export type FeedbackInput = z.infer<typeof feedbackInputSchema>;
export type ContactEntry = z.infer<typeof contactSchema>;
export type AgencyEntry = z.infer<typeof agencySchema>;
export interface Resource<T> { data: T; offline: boolean; syncedAt: number }
export interface Cursor { value: string | number; id: string }
export interface Page<T> { items: T[]; nextCursor: Cursor | null }
export function localize(value: { en: string; si: string; ta: string }, locale: z.infer<typeof languageSchema>): string {
  return (locale === 'si' ? value.si : locale === 'ta' ? value.ta : value.en).trim() || value.en;
}
