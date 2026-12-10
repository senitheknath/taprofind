import { z } from 'zod';
import { normalizeNfcDeep } from './ids';
import { sanitizeMarkdown } from './parsers';
import type { Guide, LocaleCode } from './schemas/guide';
import { PUBLISH_LIMITS } from './validation';

const ALL_LOCALES: readonly LocaleCode[] = ['en-LK', 'si-LK', 'ta-LK'];

export const LOCALE_NAMES: Record<LocaleCode, string> = {
  'en-LK': 'English',
  'si-LK': 'Sinhala',
  'ta-LK': 'Tamil',
};

export const TranslatableStepSchema = z.object({
  title: z.string().default(''),
  body: z.string().default(''),
  warnings: z.array(z.string()).default([]),
});

export const TranslatableFaqSchema = z.object({
  id: z.string().optional(),
  q: z.string().default(''),
  a: z.string().default(''),
});

export const TranslatableCalloutSchema = z.object({
  title: z.string().default(''),
  body: z.string().default(''),
});

export const TranslatableLocalePayloadSchema = z.object({
  title: z.string().default(''),
  summary: z.string().default(''),
  eligibility: z.array(z.string()).default([]),
  steps: z.record(z.string(), TranslatableStepSchema).default({}),
  faqs: z.array(TranslatableFaqSchema).default([]),
  common_mistakes: z.array(z.string()).default([]),
  search_terms: z.array(z.string()).default([]),
  callouts: z.record(z.string(), TranslatableCalloutSchema).default({}),
  cost_notes: z.record(z.string(), z.string()).default({}),
  media_alts: z.record(z.string(), z.string()).default({}),
});

export type TranslatableLocalePayload = z.infer<typeof TranslatableLocalePayloadSchema>;

export function getOtherLocales(source: LocaleCode): [LocaleCode, LocaleCode] {
  const others = ALL_LOCALES.filter((loc) => loc !== source);
  return [others[0], others[1]];
}

export function localeHasTranslatableText(guide: Guide, locale: LocaleCode): boolean {
  const content = guide.locales[locale];
  if (content.title.trim() || content.summary.trim()) return true;
  if (content.eligibility.some((x) => x.trim())) return true;
  if (content.common_mistakes.some((x) => x.trim())) return true;
  if (content.search_terms.some((x) => x.trim())) return true;
  if (content.faqs.some((f) => f.q.trim() || f.a.trim())) return true;
  if (
    Object.values(content.steps).some(
      (s) => s.title.trim() || s.body.trim() || s.warnings.some((w) => w.trim()),
    )
  ) {
    return true;
  }
  if (
    Object.values(content.callouts ?? {}).some((c) => c.title.trim() || c.body.trim())
  ) {
    return true;
  }
  if (Object.values(content.cost_notes ?? {}).some((v) => v.trim())) return true;
  if (Object.values(content.media_alts ?? {}).some((v) => v.trim())) return true;
  return false;
}

export function getLocaleTranslationReadiness(
  guide: Guide,
  locale: LocaleCode,
): {
  canTranslate: boolean;
  reason: string | null;
  filledOtherLocales: LocaleCode[];
} {
  const hasContent = localeHasTranslatableText(guide, locale);
  const others = getOtherLocales(locale);
  const filledOtherLocales = others.filter((loc) => localeHasTranslatableText(guide, loc));

  if (!hasContent) {
    const filledHint =
      filledOtherLocales.length > 0
        ? ` Switch to ${filledOtherLocales.map((l) => LOCALE_NAMES[l]).join(' or ')} to translate from there, or fill in this tab first.`
        : ' Add a title, summary, or steps in this tab first.';
    return {
      canTranslate: false,
      reason: `Nothing to translate in ${LOCALE_NAMES[locale]} yet.${filledHint}`,
      filledOtherLocales,
    };
  }

  return {
    canTranslate: true,
    reason: null,
    filledOtherLocales,
  };
}

export function extractTranslatablePayload(
  guide: Guide,
  sourceLocale: LocaleCode,
): TranslatableLocalePayload {
  const loc = guide.locales[sourceLocale];
  const steps: TranslatableLocalePayload['steps'] = {};
  for (const step of guide.steps) {
    const s = loc.steps[step.id];
    if (s && (s.title.trim() || s.body.trim() || s.warnings.some((w) => w.trim()))) {
      steps[step.id] = {
        title: s.title,
        body: s.body,
        warnings: s.warnings.filter((w) => w.trim()),
      };
    }
  }

  const callouts: TranslatableLocalePayload['callouts'] = {};
  for (const cal of guide.callouts ?? []) {
    const c = loc.callouts?.[cal.id];
    if (c && (c.title.trim() || c.body.trim())) {
      callouts[cal.id] = { title: c.title, body: c.body };
    }
  }

  const cost_notes: Record<string, string> = {};
  for (const cost of guide.costs) {
    const note = loc.cost_notes?.[cost.id];
    if (note && note.trim()) {
      cost_notes[cost.id] = note;
    }
  }

  const media_alts: Record<string, string> = {};
  for (const [k, v] of Object.entries(loc.media_alts ?? {})) {
    if (v && v.trim()) {
      media_alts[k] = v;
    }
  }
  for (const step of guide.steps) {
    for (const m of step.media) {
      const altVal = m.alt?.[sourceLocale];
      if (!m.decorative && altVal && altVal.trim() && !media_alts[m.asset]) {
        media_alts[m.asset] = altVal;
      }
    }
  }

  return normalizeNfcDeep({
    title: loc.title,
    summary: loc.summary,
    eligibility: loc.eligibility.filter((x) => x.trim()),
    steps,
    faqs: loc.faqs
      .filter((f) => f.q.trim() || f.a.trim())
      .map((f) => ({ ...(f.id ? { id: f.id } : {}), q: f.q, a: f.a })),
    common_mistakes: loc.common_mistakes.filter((x) => x.trim()),
    search_terms: loc.search_terms.filter((x) => x.trim()),
    callouts,
    cost_notes,
    media_alts,
  });
}

function clampText(value: string, max: number): string {
  const trimmed = value.normalize('NFC').trim();
  return trimmed.length > max ? trimmed.slice(0, max).trim() : trimmed;
}

export function applyTranslatedPayloads(
  guide: Guide,
  sourceLocale: LocaleCode,
  rawByLocale: Partial<Record<LocaleCode, unknown>>,
): Guide {
  const targets = getOtherLocales(sourceLocale);
  const sourceLoc = guide.locales[sourceLocale];
  const nextLocales = { ...guide.locales };

  for (const target of targets) {
    const raw = rawByLocale[target];
    if (!raw || typeof raw !== 'object') continue;
    const parsed = TranslatableLocalePayloadSchema.parse(normalizeNfcDeep(raw));
    const current = guide.locales[target];

    const nextSteps: typeof current.steps = {};
    for (const step of guide.steps) {
      const incomingStep = parsed.steps[step.id];
      if (!incomingStep) continue;
      const sanitizedBody = clampText(
        sanitizeMarkdown(incomingStep.body),
        PUBLISH_LIMITS.stepBodyMax,
      );
      const sanitizedTitle = clampText(incomingStep.title, PUBLISH_LIMITS.stepTitleMax);
      const sanitizedWarnings = incomingStep.warnings
        .map((w) => clampText(w, PUBLISH_LIMITS.warningTextMax))
        .filter(Boolean)
        .slice(0, PUBLISH_LIMITS.stepWarningsMax);

      nextSteps[step.id] = {
        title: sanitizedTitle,
        body: sanitizedBody,
        warnings: sanitizedWarnings,
      };
    }

    const nextCallouts: NonNullable<typeof current.callouts> = {};
    for (const cal of guide.callouts ?? []) {
      const inc = parsed.callouts[cal.id];
      if (!inc) continue;
      nextCallouts[cal.id] = {
        title: clampText(inc.title, PUBLISH_LIMITS.titleMax),
        body: clampText(sanitizeMarkdown(inc.body), PUBLISH_LIMITS.stepBodyMax),
      };
    }

    const nextCostNotes: Record<string, string> = {};
    for (const cost of guide.costs) {
      const inc = parsed.cost_notes[cost.id];
      if (!inc) continue;
      nextCostNotes[cost.id] = clampText(inc, 300);
    }

    const nextMediaAlts: Record<string, string> = {};
    for (const [k, inc] of Object.entries(parsed.media_alts)) {
      if (!inc.trim()) continue;
      nextMediaAlts[k] = clampText(inc, 300);
    }

    const nextFaqs = parsed.faqs.map((f, idx) => ({
      id: f.id || sourceLoc.faqs[idx]?.id || `faq_${idx}`,
      q: clampText(f.q, PUBLISH_LIMITS.titleMax),
      a: clampText(sanitizeMarkdown(f.a), PUBLISH_LIMITS.stepBodyMax),
    }));

    nextLocales[target] = {
      ...current,
      // Always keep AI translations as draft so a human reviews before publishing
      status: current.status === 'missing' ? 'draft' : current.status === 'published' ? 'draft' : current.status,
      title: clampText(parsed.title, PUBLISH_LIMITS.titleMax),
      summary: clampText(parsed.summary, PUBLISH_LIMITS.summaryMax),
      eligibility: parsed.eligibility
        .map((x) => clampText(x, PUBLISH_LIMITS.eligibilityItemMax))
        .filter(Boolean)
        .slice(0, PUBLISH_LIMITS.eligibilityMax),
      steps: nextSteps,
      faqs: nextFaqs,
      common_mistakes: parsed.common_mistakes.map((x) => clampText(x, 600)).filter(Boolean),
      search_terms: parsed.search_terms.map((x) => clampText(x, 100)).filter(Boolean),
      callouts: nextCallouts,
      cost_notes: nextCostNotes,
      media_alts: nextMediaAlts,
    };
  }

  const nextStepsList = guide.steps.map((step) => {
    if (step.media.length === 0) return step;
    let changed = false;
    const nextMedia = step.media.map((m) => {
      if (m.decorative) return m;
      let nextAlt = m.alt ? { ...m.alt } : undefined;
      for (const target of targets) {
        const translatedAlt = nextLocales[target]?.media_alts?.[m.asset];
        if (!translatedAlt || !translatedAlt.trim()) continue;
        const existingAlt = nextAlt?.[target] ?? '';
        if (translatedAlt !== existingAlt) {
          nextAlt = { ...(nextAlt ?? {}), [target]: translatedAlt };
          changed = true;
        }
      }
      return nextAlt ? { ...m, alt: nextAlt } : m;
    });
    return changed ? { ...step, media: nextMedia } : step;
  });

  return {
    ...guide,
    steps: nextStepsList,
    locales: nextLocales,
  };
}
