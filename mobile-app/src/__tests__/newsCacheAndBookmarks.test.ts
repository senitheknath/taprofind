import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addNewsBookmark,
  flushNewsBookmarkWrites,
  readNewsBookmarks,
  removeNewsBookmark,
  toggleNewsBookmark,
} from '@/cache/newsBookmarks';
import { isNewsCacheStale, readNewsCache, writeNewsCache } from '@/cache/newsCache';
import { NEWS_CONFIG, type NewsArticle } from '@/domain/news';
import { getNewsFeed } from '@/repositories/newsRepository';

const ARTICLE_SI: NewsArticle = {
  id: 'newslk_si_abc123',
  title: 'සිංහල පුවතක්',
  description: 'කෙටි විස්තරය',
  imageUrl: 'https://sinhala.news.lk/images/2026/12/09/1.jpg',
  articleUrl: 'https://sinhala.news.lk/current-affairs/1',
  category: 'කාලීන පුවත්',
  categoryKey: 'current_affairs',
  publishedAt: '2026-12-09T08:00:00.000Z',
  language: 'si',
  source: 'News.lk',
};

const ARTICLE_TA: NewsArticle = {
  id: 'newslk_ta_def456',
  title: 'தமிழ் செய்தி',
  description: 'சுருக்கம்',
  imageUrl: null,
  articleUrl: 'https://tamil.news.lk/news/2',
  category: 'செய்திகள்',
  categoryKey: 'general',
  publishedAt: '2026-12-09T09:00:00.000Z',
  language: 'ta',
  source: 'News.lk',
};

const originalFetch = global.fetch;

jest.mock('expo/fetch', () => ({ fetch: (...args: Parameters<typeof fetch>) => global.fetch(...args) }));

function bodyStream(body: string) {
  const read = jest.fn()
    .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(body) })
    .mockResolvedValue({ done: true });
  const reader = { read, cancel: jest.fn().mockResolvedValue(undefined), releaseLock: jest.fn() };
  return { getReader: () => reader };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  global.fetch = jest.fn() as unknown as typeof fetch;
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe('newsCache, newsBookmarks, and newsRepository', () => {
  it('isolates cache per language, detects expiry, and recovers from corrupted cache', async () => {
    await writeNewsCache('si', [ARTICLE_SI], { fetchedAt: Date.now() });
    await writeNewsCache('ta', [ARTICLE_TA], { fetchedAt: Date.now() - NEWS_CONFIG.cacheTTL - 1000 });

    const siCache = await readNewsCache('si');
    const taCache = await readNewsCache('ta');
    expect(siCache?.articles).toHaveLength(1);
    expect(isNewsCacheStale(siCache)).toBe(false);
    expect(isNewsCacheStale(taCache)).toBe(true);
    expect(await readNewsCache('en')).toBeNull();

    // Corrupted JSON recovers cleanly to null without throwing.
    await AsyncStorage.setItem('taprofind:news:v1:feed:en', '{corrupt');
    expect(await readNewsCache('en')).toBeNull();
  });

  it('persists, deduplicates, toggles, and removes local bookmarks across restarts', async () => {
    await addNewsBookmark(ARTICLE_SI);
    await addNewsBookmark(ARTICLE_SI);
    await addNewsBookmark(ARTICLE_TA);
    await flushNewsBookmarkWrites();

    const loaded = await readNewsBookmarks();
    expect(loaded.map((item) => item.id)).toEqual([ARTICLE_TA.id, ARTICLE_SI.id]);

    const toggledOff = await toggleNewsBookmark(ARTICLE_SI);
    expect(toggledOff.saved).toBe(false);
    expect(toggledOff.items.map((item) => item.id)).toEqual([ARTICLE_TA.id]);

    await removeNewsBookmark(ARTICLE_TA.id);
    await flushNewsBookmarkWrites();
    expect(await readNewsBookmarks()).toEqual([]);
  });

  it('preserves valid cached articles when offline or on HTTP/network failure', async () => {
    await writeNewsCache('si', [ARTICLE_SI], { fetchedAt: Date.now() - NEWS_CONFIG.cacheTTL - 5000 });
    jest.mocked(global.fetch).mockRejectedValue(new Error('Network offline'));

    const result = await getNewsFeed('si');
    expect(result.offline).toBe(true);
    expect(result.fromCache).toBe(true);
    expect(result.articles).toEqual([ARTICLE_SI]);
  });

  it('falls back to the live official Sinhala News.lk feed when English www.news.lk returns Sucuri 307', async () => {
    const sinhalaRss = `<?xml version="1.0" encoding="utf-8"?>
      <rss version="2.0">
        <channel>
          <item>
            <title>සිංහල පුවතක්</title>
            <link>https://sinhala.news.lk/current-affairs/9309</link>
            <description>කෙටි විස්තරය</description>
            <category>කාලීන පුවත්</category>
            <pubDate>Wed, 09 Dec 2026 10:00:00 +0530</pubDate>
          </item>
        </channel>
      </rss>`;

    jest.mocked(global.fetch).mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('https://www.news.lk')) {
        return {
          status: 307,
          ok: false,
          url,
          headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/html' : null) },
          body: bodyStream('<html><script>var sucuri_cloudproxy_js="";</script></html>'),
        } as unknown as Response;
      }
      return {
        status: 200,
        ok: true,
        url,
        headers: {
          get: (name: string) =>
            name.toLowerCase() === 'content-type' ? 'application/rss+xml; charset=utf-8' : null,
        },
        body: bodyStream(sinhalaRss),
      } as unknown as Response;
    });

    const result = await getNewsFeed('en', { force: true });
    expect(result.sourceStatus).toBe('ok');
    expect(result.articles).toHaveLength(1);
    expect(result.articles[0]?.articleUrl).toBe('https://sinhala.news.lk/current-affairs/9309');
  });

  it('cancels an oversized response even without a Content-Length header', async () => {
    const streams: ReturnType<typeof bodyStream>[] = [];
    jest.mocked(global.fetch).mockImplementation(async (input) => {
      const body = bodyStream('x'.repeat(NEWS_CONFIG.maxResponseBytes + 1));
      streams.push(body);
      return { ok: true, status: 200, url: String(input), headers: { get: () => null }, body } as unknown as Response;
    });
    await getNewsFeed('si', { force: true }).catch(() => undefined);
    expect(streams.length).toBeGreaterThan(0);
    for (const stream of streams) {
      expect(stream.getReader().cancel).toHaveBeenCalledTimes(1);
      expect(stream.getReader().read).toHaveBeenCalledTimes(1);
    }
  });

  it('makes zero network calls on Web platform', async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const result = await getNewsFeed('si', { force: true });
      expect(result.articles).toEqual([]);
      expect(global.fetch).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
    }
  });
});
