import { describe, expect, it } from 'vitest';
import { fuzzyMatchScore } from '../fuzzy';

describe('fuzzyMatchScore', () => {
  it('matches exact, substring, and typo-tolerant Latin terms', () => {
    expect(fuzzyMatchScore('National Identity', ['National Identity Card'])).toBeGreaterThan(70);
    expect(fuzzyMatchScore('Natonal Idntity', ['National Identity Card'])).toBeGreaterThan(20);
    expect(fuzzyMatchScore('0110000103', ['011 000 0103'])).toBeGreaterThan(60);
  });

  it('matches Sinhala and Tamil Unicode queries accurately', () => {
    expect(fuzzyMatchScore('හැඳුනුම්පත', ['[නියැදිය] ජාතික හැඳුනුම්පත නැවත ලබා ගැනීම'])).toBeGreaterThan(60);
    expect(fuzzyMatchScore('அடையாள அட்டை', ['[மாதிரி] தேசிய அடையாள அட்டை'])).toBeGreaterThan(60);
  });

  it('returns 0 when query does not match', () => {
    expect(fuzzyMatchScore('passport', ['Driving Licence'])).toBe(0);
  });
});
