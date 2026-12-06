import { describe, expect, it } from 'vitest';
import {
  UI_TRANSLATIONS,
  formatStandardDate,
  formatStandardDateTime,
  translate,
} from '../i18n/translations';

describe('UI translations and wording standard', () => {
  it('provides non-empty en, si, and ta strings for every translation key', () => {
    const enKeys = Object.keys(UI_TRANSLATIONS.en) as Array<keyof typeof UI_TRANSLATIONS.en>;
    for (const key of enKeys) {
      expect(UI_TRANSLATIONS.en[key].trim().length, `en.${key}`).toBeGreaterThan(0);
      expect(UI_TRANSLATIONS.si[key].trim().length, `si.${key}`).toBeGreaterThan(0);
      expect(UI_TRANSLATIONS.ta[key].trim().length, `ta.${key}`).toBeGreaterThan(0);
    }
  });

  it('enforces neutral wording rules without exclamation marks or banned terms', () => {
    expect(translate('en', 'actions.submitGuide')).toBe('Submit');
    const bannedPattern =
      /\b(submit|click here|please wait|oops|whoops|yay|hack|magic|awesome|unlock)\b/i;

    for (const lang of ['en', 'si', 'ta'] as const) {
      for (const [key, val] of Object.entries(UI_TRANSLATIONS[lang])) {
        expect(val, `${lang}.${key} should not contain !`).not.toContain('!');
        if (lang === 'en' && key !== 'actions.submitGuide') {
          expect(val, `en.${key} matched banned wording`).not.toMatch(bannedPattern);
        }
      }
    }
  });

  it('interpolates parameters and formats dates as "2 Dec 2026"', () => {
    expect(translate('en', 'states.noResultsFor', { query: 'NIC' })).toBe("No results for 'NIC'");
    expect(formatStandardDate('2026-12-02')).toBe('2 Dec 2026');
    expect(formatStandardDate('2026-12-02T08:15:00Z')).toBe('2 Dec 2026');
    expect(formatStandardDateTime('2026-12-02T13:20:00')).toBe('2 Dec 2026, 13:20');
  });
});
