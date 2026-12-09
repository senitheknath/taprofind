import { describe, expect, it } from 'vitest';
import { GuideSchema, validateGuideReadiness } from '../index';

describe('GuideSchema', () => {
  it('accepts a minimal JSON matching the specification with missing locales', () => {
    const sample = {
      schema_version: '1.0.0',
      id: 'gd_01jb0000000000000000000000',
      slug: 'replace-lost-national-id',
      jurisdiction: 'LK',
      type: 'replace',
      category: 'identity',
      service_name: 'National Identity Card',
      variant: 'lost',
      agency_ids: ['ag_01jb0000000000000000000001'],
      documents: [
        {
          document_id: 'doc_01jb0000000000000000000002',
          requirement: 'required',
          note_key: null,
        },
      ],
      steps: [
        {
          id: 'st_01jb0000000000000000000003',
          order: 1,
          action: 'prepare',
          channel: 'in_person',
          link: { url: 'https://example.org/form', kind: 'official' },
          contact_ids: [],
          cost: { amount: '1000.00', currency: 'LKR' },
          duration: { min: 'PT10M', max: 'PT30M' },
          media: [],
        },
      ],
      costs: [
        {
          id: 'cost_01jb0000000000000000000004',
          type: 'fee',
          amount: '1000.00',
          currency: 'LKR',
          valid_from: '2026-01-01',
          valid_to: null,
        },
      ],
      processing_time: { min: 'P3D', max: 'P14D' },
      related: [],
      sources: ['src_01jb0000000000000000000005'],
      locales: {
        'en-LK': {
          status: 'draft',
          title: 'Replace a lost NIC',
          summary: 'Sample summary',
          eligibility: ['Citizens aged 15+'],
          steps: {
            st_01jb0000000000000000000003: {
              title: 'Prepare documents',
              body: 'Bring originals.',
              warnings: [],
            },
          },
          faqs: [{ q: 'How long?', a: '3 to 14 days' }],
          common_mistakes: [],
          search_terms: ['nic'],
        },
        'si-LK': { status: 'missing' },
        'ta-LK': { status: 'missing' },
      },
      lifecycle: {
        status: 'draft',
        version: 1,
        created_by: 'Officer A',
        updated_by: 'Officer A',
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    };

    const parsed = GuideSchema.parse(sample);
    expect(parsed.locales['si-LK'].status).toBe('missing');
    expect(parsed.steps[0].cost?.amount).toBe('1000.00');
    expect(parsed.steps[0]).not.toHaveProperty('applies_when');

    const readiness = validateGuideReadiness(parsed);
    expect(readiness.readyToPublish).toBe(true);
    expect(readiness.warnings.some((w) => w.code === 'MISSING_TRANSLATION_si-LK')).toBe(true);
  });

  it('flags missing alt text on non-decorative media and missing sources as publish blockers', () => {
    const parsed = GuideSchema.parse({
      id: 'gd_01jb0000000000000000000000',
      slug: 'test-guide',
      type: 'apply',
      category: 'other',
      service_name: 'Test',
      agency_ids: [],
      documents: [],
      steps: [
        {
          id: 'st_01jb0000000000000000000001',
          order: 1,
          action: 'submit',
          channel: 'online',
          media: [{ asset: 'media/sample-1.png', decorative: false }],
        },
      ],
      costs: [],
      related: [],
      sources: [],
      locales: {
        'en-LK': {
          status: 'draft',
          title: 'Test Guide',
          summary: 'Summary',
          steps: {
            st_01jb0000000000000000000001: {
              title: 'Step 1',
              body: 'Body text',
            },
          },
        },
        'si-LK': { status: 'missing' },
        'ta-LK': { status: 'missing' },
      },
      lifecycle: {
        status: 'draft',
        version: 1,
      },
    });

    const readiness = validateGuideReadiness(parsed);
    expect(readiness.readyToPublish).toBe(false);
    expect(readiness.errors.map((e) => e.code)).toContain('MISSING_SOURCE');
    expect(readiness.errors.map((e) => e.code)).toContain('MISSING_STEP_MEDIA_ALT');
    expect(readiness.errors.map((e) => e.code)).toContain('MISSING_AGENCY');
  });

  it('catches http:// links and oversized titles/summaries before publish', () => {
    const parsed = GuideSchema.parse({
      id: 'gd_01jb0000000000000000000009',
      slug: 'long-guide',
      type: 'apply',
      category: 'identity',
      service_name: 'NIC',
      agency_ids: ['ag_01jb0000000000000000000001'],
      documents: [],
      steps: [
        {
          id: 'st_01jb0000000000000000000001',
          order: 1,
          action: 'submit',
          channel: 'online',
          media: [],
        },
      ],
      costs: [],
      related: [],
      sources: ['src_01jb0000000000000000000005'],
      locales: {
        'en-LK': {
          status: 'draft',
          title: 'A'.repeat(210),
          summary: 'B'.repeat(610),
          steps: {
            st_01jb0000000000000000000001: {
              title: 'Step 1',
              body: 'Instructions',
            },
          },
        },
        'si-LK': { status: 'missing' },
        'ta-LK': { status: 'missing' },
      },
      lifecycle: { status: 'draft' },
    });

    const readiness = validateGuideReadiness(parsed, {
      sources: [
        {
          id: 'src_01jb0000000000000000000005',
          type: 'official_portal',
          title: 'Insecure Gov Portal',
          url: 'http://gov.lk/old',
          retrieved_at: '2026-12-01',
          status: 'active',
        },
      ],
    });
    expect(readiness.readyToPublish).toBe(false);
    expect(readiness.errors.map((e) => e.code)).toContain('TITLE_TOO_LONG');
    expect(readiness.errors.map((e) => e.code)).toContain('SUMMARY_TOO_LONG');
    expect(readiness.errors.map((e) => e.code)).toContain('INVALID_SOURCE_URL');
  });
});
