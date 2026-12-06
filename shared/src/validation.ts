import {
  isSafeHttpUrl,
  isValidIsoDuration,
  isValidSriLankanPhone,
  isoDurationToMinutes,
} from './parsers';
import type { Contact, SourceRef } from './schemas/entities';
import type { Guide, LocaleCode } from './schemas/guide';

interface ValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  field: string;
  blockId?: string;
  locale?: LocaleCode;
  message: string;
}

interface GuideValidationContext {
  contacts?: Contact[];
  sources?: SourceRef[];
}

export interface GuideValidationResult {
  readyToPublish: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export function validateGuideReadiness(
  guide: Guide,
  ctx: GuideValidationContext = {},
): GuideValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const contactById = new Map((ctx.contacts ?? []).map((c) => [c.id, c]));
  const sourceById = new Map((ctx.sources ?? []).map((s) => [s.id, s]));

  const en = guide.locales['en-LK'];

  // 1. Required Basics
  if (!en.title.trim()) {
    errors.push({
      code: 'MISSING_EN_TITLE',
      severity: 'error',
      field: 'locales.en-LK.title',
      locale: 'en-LK',
      message: 'English title is required before publishing.',
    });
  }

  if (!en.summary.trim()) {
    errors.push({
      code: 'MISSING_EN_SUMMARY',
      severity: 'error',
      field: 'locales.en-LK.summary',
      locale: 'en-LK',
      message: 'English summary is required before publishing.',
    });
  }

  if (!guide.service_name.trim()) {
    errors.push({
      code: 'MISSING_SERVICE_NAME',
      severity: 'error',
      field: 'service_name',
      message: 'Service name is required (e.g. National Identity Card).',
    });
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(guide.slug)) {
    errors.push({
      code: 'INVALID_SLUG',
      severity: 'error',
      field: 'slug',
      message: 'Slug must contain only lowercase letters, numbers, and hyphens.',
    });
  }

  if (guide.agency_ids.length === 0) {
    errors.push({
      code: 'MISSING_AGENCY',
      severity: 'error',
      field: 'agency_ids',
      message: 'Select at least one responsible government agency.',
    });
  }

  // 2. Official source requirement for publishing
  if (guide.sources.length === 0) {
    errors.push({
      code: 'MISSING_SOURCE',
      severity: 'error',
      field: 'sources',
      message: 'At least one official source reference is required to publish.',
    });
  } else {
    for (const srcId of guide.sources) {
      const src = sourceById.get(srcId);
      if (src && !isSafeHttpUrl(src.url)) {
        errors.push({
          code: 'INVALID_SOURCE_URL',
          severity: 'error',
          field: 'sources',
          message: `Source "${src.title}" has an invalid URL.`,
        });
      }
    }
  }

  // 3. At least one step + per-step validation
  if (guide.steps.length === 0) {
    errors.push({
      code: 'NO_STEPS',
      severity: 'error',
      field: 'steps',
      message: 'Add at least one step to guide the citizen.',
    });
  }

  for (const step of guide.steps) {
    const locStep = en.steps[step.id];
    if (!locStep || !locStep.title.trim()) {
      errors.push({
        code: 'STEP_MISSING_TITLE',
        severity: 'error',
        field: `locales.en-LK.steps.${step.id}.title`,
        blockId: step.id,
        locale: 'en-LK',
        message: `Step ${step.order} is missing an English title.`,
      });
    }
    if (!locStep || !locStep.body.trim()) {
      errors.push({
        code: 'STEP_MISSING_BODY',
        severity: 'error',
        field: `locales.en-LK.steps.${step.id}.body`,
        blockId: step.id,
        locale: 'en-LK',
        message: `Step ${step.order} is missing step instructions.`,
      });
    }
    if (step.link && !isSafeHttpUrl(step.link.url)) {
      errors.push({
        code: 'INVALID_STEP_URL',
        severity: 'error',
        field: `steps.${step.id}.link.url`,
        blockId: step.id,
        message: `Step ${step.order} has an invalid URL.`,
      });
    }
    if (step.duration) {
      if (!isValidIsoDuration(step.duration.min) || !isValidIsoDuration(step.duration.max)) {
        errors.push({
          code: 'INVALID_STEP_DURATION',
          severity: 'error',
          field: `steps.${step.id}.duration`,
          blockId: step.id,
          message: `Step ${step.order} has an invalid ISO 8601 duration.`,
        });
      } else {
        const minM = isoDurationToMinutes(step.duration.min) ?? 0;
        const maxM = isoDurationToMinutes(step.duration.max) ?? 0;
        if (minM > maxM) {
          errors.push({
            code: 'DURATION_RANGE_INVERTED',
            severity: 'error',
            field: `steps.${step.id}.duration`,
            blockId: step.id,
            message: `Step ${step.order} minimum duration exceeds maximum duration.`,
          });
        }
      }
    }

    // Step media alt text check
    for (const m of step.media) {
      if (!m.decorative) {
        const altEn = m.alt?.['en-LK']?.trim() || en.media_alts?.[m.asset]?.trim() || '';
        if (!altEn) {
          errors.push({
            code: 'MISSING_STEP_MEDIA_ALT',
            severity: 'error',
            field: `steps.${step.id}.media`,
            blockId: step.id,
            message: `Step ${step.order} image "${m.asset}" needs descriptive alt text (or mark as decorative).`,
          });
        }
      }
    }

    // Step contact phone format check
    for (const ctId of step.contact_ids) {
      const ct = contactById.get(ctId);
      if (
        ct &&
        (ct.type === 'phone' || ct.type === 'hotline' || ct.type === 'whatsapp') &&
        !isValidSriLankanPhone(ct.value)
      ) {
        errors.push({
          code: 'INVALID_SL_PHONE',
          severity: 'error',
          field: `steps.${step.id}.contact_ids`,
          blockId: step.id,
          message: `Attached contact "${ct.label.en}" has an invalid Sri Lankan phone number (${ct.value}).`,
        });
      }
    }

    if (
      (step.channel === 'in_person' || step.channel === 'phone') &&
      step.contact_ids.length === 0 &&
      (guide.contact_ids ?? []).length === 0
    ) {
      warnings.push({
        code: 'STEP_MISSING_CONTACT',
        severity: 'warning',
        field: `steps.${step.id}.contact_ids`,
        blockId: step.id,
        message: `Step ${step.order} is ${step.channel.replace('_', ' ')} — consider attaching a contact or office address.`,
      });
    }
  }

  // 4. Standalone Media alt text checks & unassigned blocks
  for (const med of guide.media ?? []) {
    if (!med.asset) {
      errors.push({
        code: 'EMPTY_MEDIA_BLOCK',
        severity: 'error',
        field: `media.${med.id}`,
        blockId: med.id,
        message: 'Media block has no uploaded image yet.',
      });
    } else if (!med.decorative) {
      const altEn = en.media_alts?.[med.id]?.trim() || en.media_alts?.[med.asset]?.trim() || '';
      if (!altEn) {
        errors.push({
          code: 'MISSING_MEDIA_ALT',
          severity: 'error',
          field: `media.${med.id}`,
          blockId: med.id,
          message: `Media block "${med.asset}" requires alt text unless marked decorative.`,
        });
      }
    }
  }

  for (const docRef of guide.documents) {
    if (docRef.document_id.startsWith('doc_unassigned_')) {
      errors.push({
        code: 'UNASSIGNED_DOCUMENT_BLOCK',
        severity: 'error',
        field: 'documents',
        blockId: docRef.document_id,
        message: 'Document block does not have a selected document yet.',
      });
    }
  }

  for (const ctId of guide.contact_ids ?? []) {
    if (ctId.startsWith('ct_unassigned_')) {
      errors.push({
        code: 'UNASSIGNED_CONTACT_BLOCK',
        severity: 'error',
        field: 'contact_ids',
        blockId: ctId,
        message: 'Contact block does not have a selected contact yet.',
      });
    }
  }

  // 5. Guide-level attached contacts phone validation
  for (const ctId of guide.contact_ids ?? []) {
    const ct = contactById.get(ctId);
    if (
      ct &&
      (ct.type === 'phone' || ct.type === 'hotline' || ct.type === 'whatsapp') &&
      !isValidSriLankanPhone(ct.value)
    ) {
      errors.push({
        code: 'INVALID_SL_PHONE',
        severity: 'error',
        field: `contact_ids.${ctId}`,
        blockId: ctId,
        message: `Contact "${ct.label.en}" has an invalid Sri Lankan phone number (${ct.value}).`,
      });
    }
  }

  // 6. Processing time range check
  if (guide.processing_time) {
    const minM = isoDurationToMinutes(guide.processing_time.min) ?? 0;
    const maxM = isoDurationToMinutes(guide.processing_time.max) ?? 0;
    if (minM > maxM) {
      errors.push({
        code: 'PROCESSING_TIME_INVERTED',
        severity: 'error',
        field: 'processing_time',
        message: 'Processing time minimum cannot exceed maximum.',
      });
    }
  }

  // 7. Multilingual completeness warnings (Sinhala & Tamil)
  for (const loc of ['si-LK', 'ta-LK'] as const) {
    const langName = loc === 'si-LK' ? 'Sinhala' : 'Tamil';
    const content = guide.locales[loc];
    if (content.status === 'missing' || !content.title.trim()) {
      warnings.push({
        code: `MISSING_TRANSLATION_${loc}`,
        severity: 'warning',
        field: `locales.${loc}`,
        locale: loc,
        message: `${langName} (${loc}) translation is missing; preview falls back to English.`,
      });
    } else {
      const missingStepCount = guide.steps.filter(
        (s) => !content.steps[s.id]?.title?.trim() || !content.steps[s.id]?.body?.trim(),
      ).length;
      if (missingStepCount > 0) {
        warnings.push({
          code: `INCOMPLETE_STEPS_${loc}`,
          severity: 'warning',
          field: `locales.${loc}.steps`,
          locale: loc,
          message: `${langName} is missing translations for ${missingStepCount} step(s).`,
        });
      }
    }
  }

  // 9. Helpful citizen clarity checks
  if (en.eligibility.length === 0) {
    warnings.push({
      code: 'MISSING_ELIGIBILITY',
      severity: 'warning',
      field: 'locales.en-LK.eligibility',
      locale: 'en-LK',
      message: 'Add "Who can apply" eligibility points so citizens know if they qualify.',
    });
  }

  if (en.search_terms.length === 0) {
    warnings.push({
      code: 'MISSING_SEARCH_TERMS',
      severity: 'warning',
      field: 'locales.en-LK.search_terms',
      locale: 'en-LK',
      message: 'Add search keywords to help citizens find this guide.',
    });
  }

  return {
    readyToPublish: errors.length === 0,
    errors,
    warnings,
  };
}
