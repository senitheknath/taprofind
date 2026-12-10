import { formatNewsDate } from '@/utils/formatNewsDate';
import { detectAntiBotResponse, extractNewsHtmlMetadata } from '@/utils/newsHtmlExtractor';
import {
  decodeHtmlEntities,
  deduplicateAndSortArticles,
  normalizePublishedDate,
  parseNewsRssXml,
  stripHtmlMarkup,
} from '@/utils/newsRssParser';
import {
  validateNewsArticleUrl,
  validateNewsImageUrl,
} from '@/utils/newsUrl';

const SAMPLE_RSS_SI = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE rss [<!ENTITY xxe "blocked">]>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>පුවත්</title>
    <item>
      <title>දුරකථන අංකය වෙනස් නොකර &amp; ජාල මාරුවීම</title>
      <link>/current-affairs/9309-number-portability</link>
      <description><![CDATA[<p>ශ්‍රී ලංකාව තුළ <script>alert(1)</script>ගිවිසුම් අත්සන් තැබේ.&nbsp;<img src="/images/2026/12/09/portability.jpg" /></p>]]></description>
      <category>කාලීන පුවත්</category>
      <pubDate>Wed, 09 Dec 2026 10:00:00 +0530</pubDate>
    </item>
    <item>
      <title>Duplicate newer metadata</title>
      <link>https://sinhala.news.lk/current-affairs/9309-number-portability</link>
      <description></description>
      <pubDate>not-a-valid-date</pubDate>
    </item>
    <item>
      <title>කැබිනට් තීරණ</title>
      <link>https://sinhala.news.lk/cabinet-decisions/9275-cabinet</link>
      <media:thumbnail url="https://sinhala.news.lk/images/logo.png" />
      <category>කැබිනට් තීරණ</category>
      <pubDate>Tue, 08 Dec 2026 08:30:00 +0530</pubDate>
    </item>
    <item>
      <title>External untrusted link</title>
      <link>https://evil.example.com/phishing</link>
      <pubDate>Tue, 08 Dec 2026 08:00:00 +0530</pubDate>
    </item>
  </channel>
</rss>`;

const SAMPLE_ATOM_TA = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>தமிழ் அரசு &#39;செய்தி&#39;</title>
    <link href="https://tamil.news.lk/parliament/bill-passed" />
    <summary>பாராளுமன்றத்தில் சட்டமூலம் நிறைவேற்றப்பட்டது.</summary>
    <updated>2026-12-09T09:00:00Z</updated>
  </entry>
</feed>`;

describe('News.lk RSS, Atom, HTML, and URL utilities', () => {
  it('parses RSS 2.0 with Sinhala Unicode, relative URLs, HTML entities, and rejects external links/logos', () => {
    const parsed = parseNewsRssXml(SAMPLE_RSS_SI, {
      language: 'si',
      baseUrl: 'https://sinhala.news.lk',
    });
    const deduped = deduplicateAndSortArticles(parsed);

    expect(deduped).toHaveLength(2);
    expect(deduped[0]).toMatchObject({
      title: 'දුරකථන අංකය වෙනස් නොකර & ජාල මාරුවීම',
      articleUrl: 'https://sinhala.news.lk/current-affairs/9309-number-portability',
      imageUrl: 'https://sinhala.news.lk/images/2026/12/09/portability.jpg',
      categoryKey: 'current_affairs',
      language: 'si',
      source: 'News.lk',
    });
    expect(deduped[0]?.description).not.toContain('alert(1)');
    expect(deduped[0]?.description).toContain('ගිවිසුම් අත්සන් තැබේ.');

    // Logo thumbnail is rejected safely (falls back to null)
    expect(deduped[1]?.title).toBe('කැබිනට් තීරණ');
    expect(deduped[1]?.imageUrl).toBeNull();
    expect(deduped[1]?.description).toBeNull();
    expect(deduped[1]?.categoryKey).toBe('cabinet_decisions');
  });

  it('parses Atom feeds with Tamil Unicode and entities', () => {
    const parsed = parseNewsRssXml(SAMPLE_ATOM_TA, {
      language: 'ta',
      baseUrl: 'https://tamil.news.lk',
    });
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      title: "தமிழ் அரசு 'செய்தி'",
      categoryKey: 'parliament',
      language: 'ta',
      publishedAt: '2026-12-09T09:00:00.000Z',
    });
  });

  it('handles malformed XML and invalid dates without throwing or fabricating data', () => {
    expect(parseNewsRssXml('<not-xml<<', { language: 'en', baseUrl: 'https://www.news.lk' })).toEqual([]);
    expect(normalizePublishedDate('invalid-date')).toBeNull();
    expect(normalizePublishedDate('')).toBeNull();
    expect(decodeHtmlEntities('A &amp; B &#x2013; C')).toBe('A & B – C');
    expect(stripHtmlMarkup('<p>Hello <b>World</b></p>')).toBe('Hello World');
  });

  it('validates News.lk article and image URLs strictly', () => {
    expect(validateNewsArticleUrl('https://sinhala.news.lk/news/123')).toBe(
      'https://sinhala.news.lk/news/123',
    );
    expect(validateNewsArticleUrl('http://sinhala.news.lk/news/123')).toBeNull();
    expect(validateNewsArticleUrl('javascript:alert(1)')).toBeNull();
    expect(validateNewsArticleUrl('https://example.com/news/123')).toBeNull();

    expect(
      validateNewsImageUrl('/images/2026/12/09/photo.jpg', 'https://tamil.news.lk'),
    ).toBe('https://tamil.news.lk/images/2026/12/09/photo.jpg');
    expect(
      validateNewsImageUrl('/images/facebook-icon.png', 'https://tamil.news.lk'),
    ).toBeNull();
    expect(
      validateNewsImageUrl('https://evil.com/images/photo.jpg'),
    ).toBeNull();
  });

  it('extracts homepage thumbnails from SP Page Builder cards and detects Sucuri anti-bot challenges', () => {
    const html = `
      <div class="sppb-addon-article">
        <a href="/current-affairs/9309-test"><img src="/images/2026/12/09/6_large.jpg" /></a>
        <div class="sppb-article-info-wrap">
          <p class="sppb-meta-category"><a href="/current-affairs">කාලීන පුවත්</a></p>
          <h3><a href="/current-affairs/9309-test">Test Headline</a></h3>
          <div class="sppb-article-introtext">Summary text here</div>
        </div>
      </div>
    `;
    const extracted = extractNewsHtmlMetadata(html, 'si', 'https://sinhala.news.lk');
    expect(extracted.thumbnailsByUrl.get('https://sinhala.news.lk/current-affairs/9309-test')).toBe(
      'https://sinhala.news.lk/images/2026/12/09/6_large.jpg',
    );
    expect(extracted.articles).toHaveLength(1);
    expect(
      detectAntiBotResponse(307, 'text/html', '<script>var sucuri_cloudproxy_js="";</script>'),
    ).toBe(true);
    expect(detectAntiBotResponse(200, 'application/rss+xml', '<rss></rss>')).toBe(false);
  });

  it('formats relative dates cleanly and returns null when missing', () => {
    const labels = {
      justNow: 'Just now',
      minutesAgo: '{count}m ago',
      hoursAgo: '{count}h ago',
      daysAgo: '{count}d ago',
    };
    const now = Date.parse('2026-12-09T12:00:00.000Z');
    expect(formatNewsDate(null, labels, now)).toBeNull();
    expect(formatNewsDate('2026-12-09T11:59:40.000Z', labels, now)).toBe('Just now');
    expect(formatNewsDate('2026-12-09T11:45:00.000Z', labels, now)).toBe('15m ago');
    expect(formatNewsDate('2026-12-09T09:00:00.000Z', labels, now)).toBe('3h ago');
    expect(formatNewsDate('2026-12-07T12:00:00.000Z', labels, now)).toBe('2d ago');
    expect(formatNewsDate('2026-11-20T12:00:00.000Z', labels, now)).toBe('2026-11-20');
  });
});
