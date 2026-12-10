import { describe, expect, it } from 'vitest';
import {
  formatDurationRange,
  isSafeGoogleMapsUrl,
  isValidSriLankanPhone,
  parseDurationRange,
  parseDurationSingle,
  parseFriendlyAmount,
  sanitizeMarkdown,
} from '../parsers';
import { getStepDurationFields, parseStepDurationFields } from '../stepDuration';

describe('parseFriendlyAmount', () => {
  it('normalizes commas, currency prefixes, and decimals into LKR strings', () => {
    expect(parseFriendlyAmount('1,000')).toEqual({ amount: '1000.00', currency: 'LKR' });
    expect(parseFriendlyAmount('LKR 2,500.5')).toEqual({ amount: '2500.50', currency: 'LKR' });
    expect(parseFriendlyAmount('Rs. 350')).toEqual({ amount: '350.00', currency: 'LKR' });
    expect(parseFriendlyAmount('Free')).toEqual({ amount: '0.00', currency: 'LKR' });
    expect(parseFriendlyAmount('0')).toEqual({ amount: '0.00', currency: 'LKR' });
  });

  it('rejects negative or malformed amounts', () => {
    expect(parseFriendlyAmount('-500')).toBeNull();
    expect(parseFriendlyAmount('abc')).toBeNull();
    expect(parseFriendlyAmount('')).toBeNull();
  });
});

describe('ISO 8601 duration parsing & formatting', () => {
  it('parses friendly single durations', () => {
    expect(parseDurationSingle('2 weeks')).toBe('P14D');
    expect(parseDurationSingle('10 years')).toBe('P10Y');
    expect(parseDurationSingle('30 mins')).toBe('PT30M');
    expect(parseDurationSingle('1.5 hours')).toBe('PT1H30M');
    expect(parseDurationSingle('P3D')).toBe('P3D');
  });

  it('parses friendly range inputs into { min, max }', () => {
    expect(parseDurationRange('3 to 14 days')).toEqual({ min: 'P3D', max: 'P14D' });
    expect(parseDurationRange('10 - 30 minutes')).toEqual({ min: 'PT10M', max: 'PT30M' });
    expect(parseDurationRange('1 hour to 2 days')).toEqual({ min: 'PT1H', max: 'P2D' });
    expect(parseDurationRange('2 weeks')).toEqual({ min: 'P14D', max: 'P14D' });
  });

  it('formats duration ranges back into human strings', () => {
    expect(formatDurationRange({ min: 'P3D', max: 'P14D' }, 'en-LK')).toBe('3 days to 14 days');
    expect(formatDurationRange({ min: 'P14D', max: 'P14D' }, 'en-LK')).toBe('14 days');
  });
});

describe('step duration fields', () => {
  it('saves amounts and ranges as ISO values for all three selectable units', () => {
    expect(parseStepDurationFields({ min: '10', max: '30', unit: 'minutes' }))
      .toEqual({ min: 'PT10M', max: 'PT30M' });
    expect(parseStepDurationFields({ min: '1.5', max: '', unit: 'hours' }))
      .toEqual({ min: 'PT1H30M', max: 'PT1H30M' });
    expect(parseStepDurationFields({ min: '3', max: '14', unit: 'days' }))
      .toEqual({ min: 'P3D', max: 'P14D' });
  });

  it('reads existing mixed units without losing precision or converting calendar periods', () => {
    expect(getStepDurationFields({ min: 'PT1H', max: 'P2D' }))
      .toEqual({ min: '1', max: '48', unit: 'hours' });
    expect(getStepDurationFields({ min: 'PT1H30M', max: 'PT1H30M' }))
      .toEqual({ min: '1.5', max: '', unit: 'hours' });
    expect(getStepDurationFields({ min: 'P1M', max: 'P2M' })).toBeNull();
    expect(getStepDurationFields({ min: 'PT30S', max: 'PT30S' })).toBeNull();
  });

  it('distinguishes clearing a duration from entering an invalid range', () => {
    expect(parseStepDurationFields({ min: '', max: '', unit: 'minutes' })).toBeNull();
    expect(parseStepDurationFields({ min: '', max: '30', unit: 'minutes' })).toBeUndefined();
    expect(parseStepDurationFields({ min: '30', max: '10', unit: 'minutes' })).toBeUndefined();
  });
});

describe('isValidSriLankanPhone', () => {
  it('accepts valid Sri Lankan numbers and government hotlines', () => {
    expect(isValidSriLankanPhone('1919')).toBe(true);
    expect(isValidSriLankanPhone('+94 11 234 5678')).toBe(true);
    expect(isValidSriLankanPhone('011-2345678')).toBe(true);
    expect(isValidSriLankanPhone('077 123 4567')).toBe(true);
  });

  it('rejects malformed numbers', () => {
    expect(isValidSriLankanPhone('12345')).toBe(false);
    expect(isValidSriLankanPhone('+1 555 234 5678')).toBe(false);
    expect(isValidSriLankanPhone('not-a-phone')).toBe(false);
  });
});

describe('sanitizeMarkdown', () => {
  it('strips raw HTML and unsafe javascript: links while keeping safe markdown', () => {
    const dirty =
      'Visit <b>office</b> <script>alert(1)</script> or [click](javascript:alert(1)) or [official](https://example.org).';
    const clean = sanitizeMarkdown(dirty);
    expect(clean).toBe('Visit office  or click or [official](https://example.org).');
  });
});

describe('isSafeGoogleMapsUrl', () => {
  it('accepts official HTTPS Google Maps share and place links', () => {
    expect(isSafeGoogleMapsUrl('https://maps.app.goo.gl/abc123XYZ')).toBe(true);
    expect(isSafeGoogleMapsUrl('https://goo.gl/maps/abc123XYZ')).toBe(true);
    expect(
      isSafeGoogleMapsUrl('https://www.google.com/maps/place/Ceylon+Electricity+Board/@6.93,79.85,17z'),
    ).toBe(true);
    expect(isSafeGoogleMapsUrl('https://maps.google.com/?q=6.9271,79.8612')).toBe(true);
  });

  it('rejects non-HTTPS, credentialed, or non-Google-Maps URLs', () => {
    expect(isSafeGoogleMapsUrl('http://maps.app.goo.gl/abc123')).toBe(false);
    expect(isSafeGoogleMapsUrl('https://evil.example/maps/place/x')).toBe(false);
    expect(isSafeGoogleMapsUrl('https://www.google.com/search?q=ceb')).toBe(false);
    expect(isSafeGoogleMapsUrl('javascript:alert(1)')).toBe(false);
  });
});
