import { MAX_QUERY_LENGTH, sanitizeQuery } from '@/utils/sanitizeQuery';

describe('sanitizeQuery', () => {
  it('trims and normalizes repeated whitespace', () => {
    expect(sanitizeQuery('   renew   passport \t\n online  ')).toBe('renew passport online');
  });

  it('strips ASCII control chars and HTML angle brackets', () => {
    expect(sanitizeQuery('<script>alert(1)</script> renew\u0000\u0007 passport`')).toBe(
      'scriptalert(1)/script renew passport',
    );
  });

  it('preserves Sinhala ZWJ ligatures and Tamil text', () => {
    const sinhala = 'ශ්‍රී ලංකා';
    const tamil = 'பிறப்புச் சான்றிதழ்';
    expect(sanitizeQuery(`  ${sinhala}  `)).toBe(sinhala);
    expect(sanitizeQuery(`  ${tamil}  `)).toBe(tamil);
  });

  it('clamps queries to MAX_QUERY_LENGTH', () => {
    const longQuery = 'a'.repeat(MAX_QUERY_LENGTH + 40);
    const result = sanitizeQuery(longQuery);
    expect(result.length).toBe(MAX_QUERY_LENGTH);
  });

  it('returns empty string for non-string or empty input', () => {
    expect(sanitizeQuery('')).toBe('');
    expect(sanitizeQuery('    ')).toBe('');
    // @ts-expect-error runtime guard test
    expect(sanitizeQuery(null)).toBe('');
  });
});
