import { z } from 'zod';
import { isSafeHttpsUrl, isValidIsoDuration } from '../parsers';
import { DateOnlySchema } from './entities';

export const GuideTypeSchema = z.enum([
  'apply',
  'renew',
  'replace',
  'install',
  'register',
  'pay',
  'check',
  'report',
  'other',
]);
export type GuideType = z.infer<typeof GuideTypeSchema>;

export const GuideCategorySchema = z.enum([
  'identity',
  'tax',
  'transport',
  'health',
  'education',
  'business',
  'utilities',
  'digital-apps',
  'other',
]);
export type GuideCategory = z.infer<typeof GuideCategorySchema>;

const GuideVariantSchema = z
  .enum(['first-time', 'lost', 'damaged', 'correction'])
  .nullable();
export type GuideVariant = z.infer<typeof GuideVariantSchema>;

export const StepActionSchema = z.enum([
  'prepare',
  'submit',
  'visit',
  'pay',
  'wait',
  'collect',
  'install',
  'call',
  'verify',
]);
export type StepAction = z.infer<typeof StepActionSchema>;

export const StepChannelSchema = z.enum([
  'online',
  'in_person',
  'app',
  'phone',
  'post',
  'bank',
  'third_party',
]);
export type StepChannel = z.infer<typeof StepChannelSchema>;

export const DocumentRequirementSchema = z.enum(['required', 'optional', 'conditional']);
export type DocumentRequirement = z.infer<typeof DocumentRequirementSchema>;

export const CostTypeSchema = z.enum(['fee', 'fine', 'deposit', 'optional']);
export type CostType = z.infer<typeof CostTypeSchema>;

export const RelatedRelationSchema = z.enum([
  'prerequisite',
  'next_step',
  'alternative',
  'see_also',
]);
export type RelatedRelation = z.infer<typeof RelatedRelationSchema>;

export type LocaleCode = 'en-LK' | 'si-LK' | 'ta-LK';

export const LocaleStatusSchema = z.enum(['published', 'in_review', 'draft', 'missing']);
export type LocaleStatus = z.infer<typeof LocaleStatusSchema>;

export const LifecycleStatusSchema = z.enum([
  'draft',
  'in_review',
  'approved',
  'published',
  'deprecated',
]);


export const UserRoleSchema = z.enum(['author', 'admin', 'super_admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

const MoneyAmountSchema = z.object({
  amount: z.string().regex(/^\d+\.\d{2}$/, 'Amount must be formatted like 1000.00'),
  currency: z.literal('LKR').default('LKR'),
});

const IsoDurationStringSchema = z
  .string()
  .refine((v) => isValidIsoDuration(v), 'Must be a valid ISO 8601 duration (e.g. P14D, PT30M)');

const DurationRangeSchema = z.object({
  min: IsoDurationStringSchema,
  max: IsoDurationStringSchema,
});

const StepLinkSchema = z.object({
  url: z
    .string()
    .trim()
    .refine((v) => isSafeHttpsUrl(v), 'Step link must start with https:// (required for publishing)'),
  kind: z.enum(['official', 'portal', 'app_store', 'form', 'other']).default('official'),
});

const StepMediaItemSchema = z.object({
  asset: z
    .string()
    .trim()
    .regex(/^media\/[a-z0-9._-]+$/, 'Media asset must be a sanitized path inside media/'),
  decorative: z.boolean().default(false),
  alt: z
    .object({
      'en-LK': z.string().optional(),
      'si-LK': z.string().optional(),
      'ta-LK': z.string().optional(),
    })
    .optional(),
});

const StepSchema = z.object({
  id: z.string().regex(/^st_[a-z0-9_-]+$/, 'Step ID must start with st_'),
  order: z.number().int().min(1),
  action: StepActionSchema,
  channel: StepChannelSchema,
  link: StepLinkSchema.nullable().default(null),
  contact_ids: z.array(z.string().regex(/^ct_[a-z0-9_-]+$/)).default([]),
  cost: MoneyAmountSchema.nullable().default(null),
  duration: DurationRangeSchema.nullable().default(null),
  media: z.array(StepMediaItemSchema).default([]),
  // Optional condition describing when this step applies.
  applies_when: z.string().nullable().optional(),
});
export type GuideStep = z.infer<typeof StepSchema>;

const GuideDocumentRefSchema = z.object({
  document_id: z.string().regex(/^doc_[a-z0-9_-]+$/),
  requirement: DocumentRequirementSchema.default('required'),
  note_key: z.string().nullable().default(null),
});

const GuideCostSchema = z.object({
  id: z.string().regex(/^cost_[a-z0-9_-]+$/),
  type: CostTypeSchema.default('fee'),
  amount: z.string().regex(/^\d+\.\d{2}$/, 'Amount must be formatted like 1000.00'),
  currency: z.literal('LKR').default('LKR'),
  valid_from: DateOnlySchema,
  valid_to: DateOnlySchema.nullable().default(null),
});

const RelatedGuideRefSchema = z.object({
  guide_id: z.string().regex(/^gd_[a-z0-9_-]+$/),
  relation: RelatedRelationSchema.default('see_also'),
});

const CalloutBlockSchema = z.object({
  id: z.string().regex(/^cal_[a-z0-9_-]+$/),
  kind: z.enum(['warning', 'tip', 'info']).default('warning'),
});

const GuideMediaBlockSchema = z.object({
  id: z.string().regex(/^med_[a-z0-9_-]+$/),
  asset: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^media\/[a-z0-9._-]+$/.test(v),
      'Media asset must be inside media/',
    ),
  decorative: z.boolean().default(false),
});

const LocaleStepContentSchema = z.object({
  title: z.string().default(''),
  body: z.string().default(''),
  warnings: z.array(z.string()).default([]),
});

const LocaleFaqItemSchema = z.object({
  id: z.string().optional(),
  q: z.string().default(''),
  a: z.string().default(''),
});

const LocaleCalloutContentSchema = z.object({
  title: z.string().default(''),
  body: z.string().default(''),
});

const LocaleGuideContentSchema = z.object({
  status: LocaleStatusSchema.default('missing'),
  title: z.string().default(''),
  summary: z.string().default(''),
  eligibility: z.array(z.string()).default([]),
  steps: z.record(z.string(), LocaleStepContentSchema).default({}),
  faqs: z.array(LocaleFaqItemSchema).default([]),
  common_mistakes: z.array(z.string()).default([]),
  search_terms: z.array(z.string()).default([]),
  callouts: z.record(z.string(), LocaleCalloutContentSchema).optional(),
  cost_notes: z.record(z.string(), z.string()).optional(),
  media_alts: z.record(z.string(), z.string()).optional(),
});

const BlockKindSchema = z.enum([
  'step',
  'faq',
  'callout',
  'contact',
  'document',
  'fee',
  'media',
]);
export type BlockKind = z.infer<typeof BlockKindSchema>;

const BlockOrderItemSchema = z.object({
  kind: BlockKindSchema,
  ref_id: z.string().min(1),
});
export type BlockOrderItem = z.infer<typeof BlockOrderItemSchema>;

const LifecycleSchema = z.object({
  status: LifecycleStatusSchema.default('draft'),
  created_by: z.string().default(''),
  creator_uid: z.string().min(1).optional(),
  updated_by: z.string().default(''),
  created_at: z.string().default(''),
  updated_at: z.string().default(''),
  first_published_at: z.string().optional(),
  approved_by: z.string().optional(),
  submitted_by: z.string().optional(),
});

export const GuideSchema = z.object({
  schema_version: z.literal('1.0.0').default('1.0.0'),
  id: z.string().regex(/^gd_[a-z0-9_-]+$/, 'Guide ID must start with gd_'),
  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may only contain lowercase letters, numbers, and hyphens',
    ),
  jurisdiction: z.literal('LK').default('LK'),
  type: GuideTypeSchema,
  category: GuideCategorySchema,
  service_name: z.string().trim().default(''),
  variant: GuideVariantSchema.default(null),
  agency_ids: z.array(z.string().regex(/^ag_[a-z0-9_-]+$/)).default([]),
  documents: z.array(GuideDocumentRefSchema).default([]),
  steps: z.array(StepSchema).default([]),
  costs: z.array(GuideCostSchema).default([]),
  processing_time: DurationRangeSchema.nullable().default(null),
  related: z.array(RelatedGuideRefSchema).default([]),
  sources: z.array(z.string().regex(/^src_[a-z0-9_-]+$/)).default([]),
  contact_ids: z.array(z.string().regex(/^ct_[a-z0-9_-]+$/)).optional(),
  callouts: z.array(CalloutBlockSchema).optional(),
  media: z.array(GuideMediaBlockSchema).optional(),
  block_order: z.array(BlockOrderItemSchema).optional(),
  locales: z.object({
    'en-LK': LocaleGuideContentSchema,
    'si-LK': LocaleGuideContentSchema,
    'ta-LK': LocaleGuideContentSchema,
  }),
  lifecycle: LifecycleSchema,
});

export type Guide = z.infer<typeof GuideSchema>;

export interface GuideIndexItem {
  id: string;
  slug: string;
  title: string;
  status: z.infer<typeof LifecycleStatusSchema>;
  category: GuideCategory;
  type?: GuideType;
  service_name?: string;
  updated_at: string;
  search_fields?: string[];
  locale_statuses?: {
    'en-LK': LocaleStatus;
    'si-LK': LocaleStatus;
    'ta-LK': LocaleStatus;
  };
}
