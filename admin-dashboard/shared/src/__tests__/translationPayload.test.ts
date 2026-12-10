import { describe, expect, it } from 'vitest';
import {
  GuideSchema,
  applyTranslatedPayloads,
  createGuideFromTemplate,
  extractTranslatablePayload,
  getLocaleTranslationReadiness,
} from '../index';

describe('AI translation payload helpers', () => {
  const buildGuide = () => {
    const base = createGuideFromTemplate('apply', 'Admin');
    const stepId = base.steps[0].id;
    return GuideSchema.parse({
      ...base,
      slug: 'nic-apply',
      steps: [
        {
          ...base.steps[0],
          media: [
            {
              asset: 'media/form.webp',
              decorative: false,
              alt: { 'en-LK': 'Application form front page' },
            },
          ],
        },
      ],
      locales: {
        ...base.locales,
        'en-LK': {
          ...base.locales['en-LK'],
          status: 'draft',
          title: 'Apply for a National ID',
          summary: 'Step-by-step instructions.',
          eligibility: ['Sri Lankan citizen'],
          steps: {
            [stepId]: {
              title: 'Fill the form',
              body: 'Visit [DRP](https://drp.gov.lk) and **submit**.',
              warnings: ['Bring originals'],
            },
          },
          faqs: [{ id: 'faq_1', q: 'How long?', a: '7 days' }],
          common_mistakes: ['Missing signature'],
          search_terms: ['nic', 'id'],
        },
        'si-LK': { status: 'missing' },
        'ta-LK': { status: 'missing' },
      },
    });
  };

  it('detects empty vs filled tabs and points users to filled tabs', () => {
    const guide = buildGuide();
    const enReady = getLocaleTranslationReadiness(guide, 'en-LK');
    expect(enReady.canTranslate).toBe(true);
    expect(enReady.reason).toBeNull();

    const taReady = getLocaleTranslationReadiness(guide, 'ta-LK');
    expect(taReady.canTranslate).toBe(false);
    expect(taReady.reason).toContain('Tamil');
    expect(taReady.reason).toContain('English');
  });

  it('extracts translatable fields including step media alt text and merges safely into both target locales', () => {
    const guide = buildGuide();
    const stepId = guide.steps[0].id;
    const extracted = extractTranslatablePayload(guide, 'en-LK');
    expect(extracted.title).toBe('Apply for a National ID');
    expect(extracted.media_alts['media/form.webp']).toBe('Application form front page');

    const merged = applyTranslatedPayloads(
      guide,
      'en-LK',
      {
        'si-LK': {
          title: 'ජාතික හැඳුනුම්පත සඳහා අයදුම් කරන්න',
          summary: 'පියවරෙන් පියවර උපදෙස්.',
          eligibility: ['ශ්‍රී ලාංකික පුරවැසියන්'],
          steps: {
            [stepId]: {
              title: 'පෝරමය පුරවන්න',
              body: '[DRP](https://drp.gov.lk) වෙත ගොස් **ඉදිරිපත් කරන්න**.',
              warnings: ['මුල් පිටපත් රැගෙන එන්න'],
            },
          },
          faqs: [{ id: 'faq_1', q: 'කොපමණ කල් යනවාද?', a: 'දින 7' }],
          common_mistakes: ['අත්සන නොමැති වීම'],
          search_terms: ['හැඳුනුම්පත'],
          callouts: {},
          cost_notes: {},
          media_alts: { 'media/form.webp': 'අයදුම්පතේ මුල් පිටුව' },
        },
        'ta-LK': {
          title: 'A'.repeat(250),
          summary: 'படிப்படியான வழிகாட்டி.',
          eligibility: ['இலங்கை பிரஜை'],
          steps: {
            [stepId]: {
              title: 'படிவத்தை நிரப்பவும்',
              body: '<script>alert(1)</script>படிவத்தை சமர்ப்பிக்கவும்.',
              warnings: [],
            },
          },
          faqs: [],
          common_mistakes: [],
          search_terms: ['அடையாள அட்டை'],
          callouts: {},
          cost_notes: {},
          media_alts: { 'media/form.webp': 'விண்ணப்பப் படிவம்' },
        },
      },
    );

    expect(merged.locales['si-LK'].status).toBe('draft');
    expect(merged.locales['si-LK'].title).toBe('ජාතික හැඳුනුම්පත සඳහා අයදුම් කරන්න');
    expect(merged.steps[0].media[0].alt?.['si-LK']).toBe('අයදුම්පතේ මුල් පිටුව');
    expect(merged.steps[0].media[0].alt?.['ta-LK']).toBe('விண்ணப்பப் படிவம்');
    // Oversized title is clamped to 200 chars & raw script tags stripped
    expect(merged.locales['ta-LK'].title.length).toBeLessThanOrEqual(200);
    expect(merged.locales['ta-LK'].steps[stepId].body).not.toContain('<script>');
  });

  it('replaces existing target locale translations directly', () => {
    const guide = buildGuide();
    guide.locales['si-LK'].title = 'Old Sinhala Title';
    guide.locales['si-LK'].summary = 'Old Sinhala Summary';
    guide.locales['si-LK'].status = 'draft';

    const merged = applyTranslatedPayloads(guide, 'en-LK', {
      'si-LK': {
        title: 'නව සිංහල මාතෘකාව',
        summary: 'නව සිංහල සාරාංශය',
      },
    });

    expect(merged.locales['si-LK'].title).toBe('නව සිංහල මාතෘකාව');
    expect(merged.locales['si-LK'].summary).toBe('නව සිංහල සාරාංශය');
  });
});
