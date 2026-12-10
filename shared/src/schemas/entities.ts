import { z } from 'zod';
import { isSafeGoogleMapsUrl, isSafeHttpsUrl, isValidSriLankanPhone } from '../parsers';

const LocalizedTextSchema = z.object({
  en: z.string().default(''),
  si: z.string().default(''),
  ta: z.string().default(''),
});

const EntityStatusSchema = z.enum(['active', 'archived']);

export const DateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be formatted as YYYY-MM-DD');

export const ContactTypeSchema = z.enum([
  'phone',
  'email',
  'office',
  'hotline',
  'website',
  'whatsapp',
]);
export type ContactType = z.infer<typeof ContactTypeSchema>;

const ContactGeoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const ContactSchema = z
  .object({
    id: z.string().regex(/^ct_[a-z0-9_-]+$/, 'Contact ID must start with ct_'),
    type: ContactTypeSchema,
    agency_id: z
      .string()
      .regex(/^ag_[a-z0-9_-]+$/, 'Agency ID must start with ag_')
      .nullable()
      .default(null),
    label: LocalizedTextSchema,
    value: z.string().trim().min(1, 'Contact value is required'),
    hours: z.string().default(''),
    address: LocalizedTextSchema.default({ en: '', si: '', ta: '' }),
    geo: ContactGeoSchema.nullable().default(null),
    maps_url: z.string().trim().default(''),
    status: EntityStatusSchema.default('active'),
    last_verified: DateOnlySchema.or(z.literal('')).default(''),
  })
  .superRefine((data, ctx) => {
    if (!data.label.en.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['label', 'en'],
        message: 'English label is required',
      });
    }
    if (
      (data.type === 'phone' || data.type === 'hotline' || data.type === 'whatsapp') &&
      !isValidSriLankanPhone(data.value)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message:
          'Must be a valid Sri Lankan phone or hotline (e.g. +94 11 234 5678, 011 234 5678, or 1919)',
      });
    }
    if (data.type === 'email' && !z.string().email().safeParse(data.value).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Must be a valid email address',
      });
    }
    if (data.type === 'website' && !isSafeHttpsUrl(data.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Website must start with https:// (without embedded password)',
      });
    }
    if (data.maps_url && !isSafeGoogleMapsUrl(data.maps_url)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maps_url'],
        message:
          'Location link must be a valid HTTPS Google Maps URL (e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/...)',
      });
    }
  });

export type Contact = z.infer<typeof ContactSchema>;

export const AgencySchema = z
  .object({
    id: z.string().regex(/^ag_[a-z0-9_-]+$/, 'Agency ID must start with ag_'),
    name: LocalizedTextSchema,
    website: z.string().trim().default(''),
    hotline: z.string().trim().default(''),
    email: z.string().trim().default(''),
    hours: z.string().default(''),
    address: LocalizedTextSchema.default({ en: '', si: '', ta: '' }),
    geo: ContactGeoSchema.nullable().default(null),
    maps_url: z.string().trim().default(''),
    status: EntityStatusSchema.default('active'),
  })
  .superRefine((data, ctx) => {
    if (!data.name.en.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name', 'en'],
        message: 'English agency name is required',
      });
    }
    if (data.website && !isSafeHttpsUrl(data.website)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['website'],
        message: 'Website must start with https:// (without embedded password)',
      });
    }
    if (data.hotline && !isValidSriLankanPhone(data.hotline)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hotline'],
        message: 'Hotline must be a valid Sri Lankan phone or short code',
      });
    }
    if (data.email && !z.string().email().safeParse(data.email).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email'],
        message: 'Email must be valid',
      });
    }
    if (data.maps_url && !isSafeGoogleMapsUrl(data.maps_url)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maps_url'],
        message:
          'Location link must be a valid HTTPS Google Maps URL (e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/...)',
      });
    }
  });

export type Agency = z.infer<typeof AgencySchema>;

export const DocumentSchema = z
  .object({
    id: z.string().regex(/^doc_[a-z0-9_-]+$/, 'Document ID must start with doc_'),
    name: LocalizedTextSchema,
    description: LocalizedTextSchema.default({ en: '', si: '', ta: '' }),
    where_to_get: LocalizedTextSchema.default({ en: '', si: '', ta: '' }),
    get_it_guide_id: z
      .string()
      .regex(/^gd_[a-z0-9_-]+$/, 'Guide ID must start with gd_')
      .nullable()
      .default(null),
    status: EntityStatusSchema.default('active'),
  })
  .superRefine((data, ctx) => {
    if (!data.name.en.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name', 'en'],
        message: 'English document name is required',
      });
    }
  });

export type RequiredDocument = z.infer<typeof DocumentSchema>;

export const SourceTypeSchema = z.enum([
  'official_portal',
  'gazette',
  'circular',
  'legislation',
  'official_form',
  'press_release',
  'other',
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const SourceSchema = z.object({
  id: z.string().regex(/^src_[a-z0-9_-]+$/, 'Source ID must start with src_'),
  type: SourceTypeSchema.default('official_portal'),
  title: z.string().trim().min(1, 'Source title is required'),
  url: z
    .string()
    .trim()
    .refine(
      (v) => isSafeHttpsUrl(v),
      'Source URL must start with https:// (required for publishing)',
    ),
  retrieved_at: DateOnlySchema,
  status: EntityStatusSchema.default('active'),
});

export type SourceRef = z.infer<typeof SourceSchema>;
