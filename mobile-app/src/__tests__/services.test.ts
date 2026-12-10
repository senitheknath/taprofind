import { execFileSync } from 'node:child_process';
import { bootstrapSchema, catalogSchema, feedbackInputSchema, guideSchema, savedSchema } from '@/domain/public';
import { TEST_CATALOG } from '@/testing/fixtures';
describe('Public wire contract and citizen writes', () => {
  it('rejects an editorial document containing private review fields', () => {
    expect(catalogSchema.safeParse({ ...TEST_CATALOG, review_comments: ['private'] }).success).toBe(false);
  });
  it('requires a real published state and a bounded search index', () => {
    expect(catalogSchema.safeParse({ ...TEST_CATALOG, visibility: 'draft' }).success).toBe(false);
    expect(catalogSchema.safeParse({ ...TEST_CATALOG, searchKeys: Array(129).fill('word') }).success).toBe(false);
  });
  it('rejects credential-bearing links and oversized content', () => {
    expect(catalogSchema.safeParse({ ...TEST_CATALOG, sourceUrl: 'https://user:password@gov.lk/' }).success).toBe(false);
    expect(catalogSchema.safeParse({ ...TEST_CATALOG, summary: 'x'.repeat(601) }).success).toBe(false);
  });
  it('validates feedback before a write and never accepts staff-role fields', () => {
    expect(feedbackInputSchema.safeParse({ kind: 'feedback', serviceId: '', message: '   ' }).success).toBe(false);
    expect(feedbackInputSchema.safeParse({ kind: 'feedback', serviceId: '', message: 'Useful feedback', role: 'admin' }).success).toBe(false);
  });
  it('requires full guide details rather than treating summary cards as guides', () => {
    expect(guideSchema.safeParse(TEST_CATALOG).success).toBe(false);
  });
  it('rejects arbitrary extra fields on saved snapshots', () => {
    expect(savedSchema.safeParse({ ...TEST_CATALOG, role: 'super_admin' }).success).toBe(false);
  });
});

it('accepts documents produced by the real publication tool', () => {
  const script = "import {buildPublication} from '../data-base/scripts/lib/public-content.mjs'; import {fixture} from '../data-base/tests/helpers/publication-fixture.mjs'; process.stdout.write(JSON.stringify(buildPublication(fixture())));";
  const output = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' }));
  expect(bootstrapSchema.safeParse(output.bootstrap).success).toBe(true);
  for (const entry of output.published) {
    expect(catalogSchema.safeParse(entry.catalog).success).toBe(true);
    expect(guideSchema.safeParse(entry.detail).success).toBe(true);
  }
});
it('accepts the reviewed production reference projection without inventing guides', () => {
  const script = "import fs from 'node:fs'; import {buildPublication} from '../data-base/scripts/lib/public-content.mjs'; process.stdout.write(JSON.stringify(buildPublication({config:JSON.parse(fs.readFileSync('../data-base/migration-input/reference-data.review.json','utf8'))})));";
  const output = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' }));
  expect(bootstrapSchema.parse(output.bootstrap).categories).toHaveLength(9);
  expect(output.published).toHaveLength(0);
});
