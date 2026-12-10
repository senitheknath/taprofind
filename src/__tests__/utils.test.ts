import { describe, expect, it } from 'vitest';
import { getVerifiedDate, isIsoDateString, isOfficiallyConfirmed } from '@/domain/verification';
import { isCallableNumber } from '@/utils/callNumber';
import { formatNewsDate } from '@/utils/formatNewsDate';
import { parseNewsRssXml } from '@/utils/newsRssParser';
import { isAllowedNewsHost, validateNewsArticleUrl, validateNewsImageUrl } from '@/utils/newsUrl';
import { buildMapsUrl, extractSriLankaArea, isSafeGoogleMapsUrl, isWithinSriLanka } from '@/utils/openMaps';
import { validateMediaUrl } from '@/utils/safeMediaUrl';
import { isAllowedDomain, validateExternalUrl } from '@/utils/safeOpenUrl';
import { sanitizeQuery } from '@/utils/sanitizeQuery';

describe('Web utility & domain checks', () => {
  it('sanitizes search queries safely', () => {
    expect(sanitizeQuery('  passport   renewal \n ')).toBe('passport renewal');
    expect(sanitizeQuery('\u0000hello\u001Fworld')).toBe('hello world');
  });

  it('validates official government URLs strictly', () => {
    expect(isAllowedDomain('immigration.gov.lk')).toBe(true);
    expect(isAllowedDomain('eservices.immigration.gov.lk')).toBe(true);
    expect(isAllowedDomain('evil.com')).toBe(false);

    expect(validateExternalUrl('https://immigration.gov.lk/passports').allowed).toBe(true);
    expect(validateExternalUrl('http://immigration.gov.lk/passports').allowed).toBe(false);
    expect(validateExternalUrl('https://example.com').allowed).toBe(false);
  });

  it('validates allowlisted media URLs', () => {
    expect(validateMediaUrl('https://taprofind-citizen.web.app/media/passport.png').allowed).toBe(true);
    expect(validateMediaUrl('https://immigration.gov.lk/images/form.png').allowed).toBe(true);
    expect(validateMediaUrl('javascript:alert(1)').allowed).toBe(false);
  });

  it('validates phone numbers', () => {
    expect(isCallableNumber('1919')).toBe(true);
    expect(isCallableNumber('+94 11 210 1500')).toBe(true);
    expect(isCallableNumber('not-a-phone')).toBe(false);
  });

  it('builds safe Google Maps URLs and detects Sri Lanka bounds', () => {
    expect(isSafeGoogleMapsUrl('https://maps.app.goo.gl/abc123')).toBe(true);
    expect(isSafeGoogleMapsUrl('http://maps.google.com/?q=Colombo')).toBe(false);
    expect(isWithinSriLanka({ lat: 6.9271, lng: 79.8612 })).toBe(true);
    expect(isWithinSriLanka({ lat: 51.5072, lng: -0.1276 })).toBe(false);
    expect(extractSriLankaArea('Suhurupaya, Battaramulla')).toBe('Battaramulla');
    expect(buildMapsUrl({ address: 'Suhurupaya, Battaramulla' })).toContain(
      'https://www.google.com/maps/search/?api=1&query=',
    );
  });

  it('validates official News.lk URLs and parses RSS XML', () => {
    expect(isAllowedNewsHost('www.news.lk')).toBe(true);
    expect(isAllowedNewsHost('sinhala.news.lk')).toBe(true);
    expect(isAllowedNewsHost('fake-news.lk')).toBe(false);
    expect(validateNewsArticleUrl('https://www.news.lk/news/politics/item/123')).toBe(
      'https://www.news.lk/news/politics/item/123',
    );
    expect(validateNewsImageUrl('https://www.news.lk/media/photo.jpg')).toBe(
      'https://www.news.lk/media/photo.jpg',
    );
    expect(validateNewsImageUrl('https://www.news.lk/images/logo.png')).toBeNull();

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel>
        <item>
          <title>Cabinet approves digital citizen portal</title>
          <link>https://www.news.lk/news/politics/item/999-digital-portal</link>
          <description>Official announcement from Colombo.</description>
          <pubDate>Thu, 10 Dec 2026 06:00:00 GMT</pubDate>
        </item>
      </channel></rss>`;

    const parsed = parseNewsRssXml(xml, {
      language: 'en',
      baseUrl: 'https://www.news.lk',
      defaultCategoryKey: 'current_affairs',
    });
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.title).toBe('Cabinet approves digital citizen portal');
  });

  it('gates verification dates on official_confirmed confidence', () => {
    expect(isIsoDateString('2026-12-01')).toBe(true);
    expect(isOfficiallyConfirmed('official_confirmed')).toBe(true);
    expect(isOfficiallyConfirmed('secondary_source')).toBe(false);
    expect(getVerifiedDate('official_confirmed', '2026-12-01')).toBe('2026-12-01');
    expect(getVerifiedDate('secondary_source', '2026-12-01')).toBeUndefined();
  });

  it('formats news dates safely', () => {
    const labels = {
      justNow: 'Just now',
      minutesAgo: '{count}m ago',
      hoursAgo: '{count}h ago',
      daysAgo: '{count}d ago',
    };
    const recent = new Date(Date.now() - 10_000).toISOString();
    expect(formatNewsDate(recent, labels)).toBe('Just now');
  });
});
