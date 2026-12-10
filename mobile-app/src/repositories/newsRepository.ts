import { Platform } from 'react-native';
import { fetch } from 'expo/fetch';
import { isNewsCacheStale, readNewsCache, writeNewsCache } from '@/cache/newsCache';
import {
  getNewsEdition,
  NEWS_CONFIG,
  NEWS_CONTENT_POLICY,
  type NewsArticle,
  type NewsFeedResult,
  type NewsLanguage,
} from '@/domain/news';
import { detectAntiBotResponse, extractNewsHtmlMetadata } from '@/utils/newsHtmlExtractor';
import { deduplicateAndSortArticles, parseNewsRssXml } from '@/utils/newsRssParser';
import { isAllowedNewsHost } from '@/utils/newsUrl';

interface FetchTextResult {
  status: number;
  contentType: string;
  body: string;
  etag: string | null;
  lastModified: string | null;
  notModified: boolean;
  antiBot: boolean;
}

const inflightRequests = new Map<NewsLanguage, Promise<NewsFeedResult>>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds * 1000, 15_000);
  }
  const dateMs = Date.parse(headerValue);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    return delta > 0 ? Math.min(delta, 15_000) : null;
  }
  return null;
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

async function readBoundedBody(response: Awaited<ReturnType<typeof fetch>>): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const bytes = new Uint8Array(NEWS_CONFIG.maxResponseBytes);
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (length + chunk.value.byteLength > bytes.length) {
        await reader.cancel().catch(() => undefined);
        throw Object.assign(new Error('News response exceeded size limit'), { code: 'news/too-large' });
      }
      bytes.set(chunk.value, length);
      length += chunk.value.byteLength;
    }
    return new TextDecoder().decode(bytes.subarray(0, length));
  } finally {
    reader.releaseLock();
  }
}

async function fetchWithSafety(
  url: string,
  options?: { etag?: string | null; lastModified?: string | null; signal?: AbortSignal },
): Promise<FetchTextResult> {
  let attempt = 0;

  while (attempt <= NEWS_CONFIG.maxRetries) {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    options?.signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timeout = setTimeout(() => controller.abort(), NEWS_CONFIG.requestTimeout);

    try {
      const headers: Record<string, string> = {
        Accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.9',
      };
      if (options?.etag) headers['If-None-Match'] = options.etag;
      if (options?.lastModified) headers['If-Modified-Since'] = options.lastModified;

      const response = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      // Validate destination host after any redirect.
      if (response.url) {
        try {
          const finalUrl = new URL(response.url);
          if (finalUrl.protocol !== 'https:' || !isAllowedNewsHost(finalUrl.hostname)) {
            throw Object.assign(new Error('Unexpected redirect host'), { code: 'news/invalid-host' });
          }
        } catch {
          throw Object.assign(new Error('Invalid redirect destination'), { code: 'news/invalid-host' });
        }
      }

      if (response.status === 304) {
        return {
          status: 304,
          contentType: response.headers.get('content-type') ?? '',
          body: '',
          etag: response.headers.get('etag') ?? options?.etag ?? null,
          lastModified: response.headers.get('last-modified') ?? options?.lastModified ?? null,
          notModified: true,
          antiBot: false,
        };
      }

      const contentLengthHeader = response.headers.get('content-length');
      if (contentLengthHeader) {
        const declaredBytes = Number(contentLengthHeader);
        if (Number.isFinite(declaredBytes) && declaredBytes > NEWS_CONFIG.maxResponseBytes) {
          throw Object.assign(new Error('News response exceeded size limit'), { code: 'news/too-large' });
        }
      }

      const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
      const body = await readBoundedBody(response);

      const antiBot = detectAntiBotResponse(response.status, contentType, body.slice(0, 1024));
      if (antiBot) {
        return {
          status: response.status,
          contentType,
          body: '',
          etag: null,
          lastModified: null,
          notModified: false,
          antiBot: true,
        };
      }

      if (response.ok) {
        return {
          status: response.status,
          contentType,
          body,
          etag: response.headers.get('etag'),
          lastModified: response.headers.get('last-modified'),
          notModified: false,
          antiBot: false,
        };
      }

      if (isRetryableStatus(response.status) && attempt < NEWS_CONFIG.maxRetries) {
        const retryAfter = parseRetryAfterMs(response.headers.get('retry-after'));
        const delayMs = retryAfter ?? Math.min(800 * 2 ** attempt, 4000);
        attempt += 1;
        await sleep(delayMs);
        continue;
      }

      throw Object.assign(new Error(`HTTP ${response.status}`), {
        code: 'news/http-error',
        status: response.status,
      });
    } catch (error) {
      controller.abort();
      if (options?.signal?.aborted) {
        throw Object.assign(new Error('News request cancelled'), { code: 'aborted' });
      }
      if ((error as { code?: string })?.code === 'news/invalid-host' || (error as { code?: string })?.code === 'news/too-large') {
        throw error;
      }
      if (attempt < NEWS_CONFIG.maxRetries) {
        attempt += 1;
        await sleep(Math.min(800 * 2 ** (attempt - 1), 4000));
        continue;
      }
      throw error;
    } finally {
      clearTimeout(timeout);
      options?.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw Object.assign(new Error('News request failed'), { code: 'news/network-error' });
}

function applyContentPolicy(articles: NewsArticle[]): NewsArticle[] {
  return articles.map((item) => ({
    ...item,
    imageUrl: NEWS_CONTENT_POLICY.allowImagePreviews ? item.imageUrl : null,
    description: NEWS_CONTENT_POLICY.allowDescriptionPreviews ? item.description : null,
  }));
}

async function fetchRemoteEdition(
  language: NewsLanguage,
  existingMeta?: { etag?: string | null; lastModified?: string | null },
  signal?: AbortSignal,
): Promise<{
  status: 'ok' | 'not_modified' | 'bot_protection';
  articles: NewsArticle[];
  etag: string | null;
  lastModified: string | null;
}> {
  const edition = getNewsEdition(language);
  const primaryFeed = edition.rssFeeds[0];
  if (!primaryFeed) {
    return { status: 'ok', articles: [], etag: null, lastModified: null };
  }

  // Probe the primary RSS feed first (supports ETag/Last-Modified and fast anti-bot detection).
  const primaryResult = await fetchWithSafety(primaryFeed.url, {
    etag: existingMeta?.etag,
    lastModified: existingMeta?.lastModified,
    signal,
  });

  if (primaryResult.antiBot) {
    return { status: 'bot_protection', articles: [], etag: null, lastModified: null };
  }
  if (primaryResult.notModified) {
    return {
      status: 'not_modified',
      articles: [],
      etag: primaryResult.etag,
      lastModified: primaryResult.lastModified,
    };
  }

  const collected: NewsArticle[] = [];
  if (primaryResult.contentType.includes('xml') || /<rss\b|<feed\b/i.test(primaryResult.body)) {
    collected.push(
      ...parseNewsRssXml(primaryResult.body, {
        language,
        baseUrl: edition.baseUrl,
        defaultCategoryKey: primaryFeed.categoryKey,
      }),
    );
  }

  // Fetch remaining verified category RSS feeds + homepage thumbnail map in parallel.
  const secondaryFeeds = edition.rssFeeds.slice(1);
  const [secondaryOutcomes, homeOutcome] = await Promise.all([
    Promise.allSettled(
      secondaryFeeds.map(async (feed) => {
        const res = await fetchWithSafety(feed.url, { signal });
        if (res.antiBot || res.notModified) return [];
        if (!res.contentType.includes('xml') && !/<rss\b|<feed\b/i.test(res.body)) return [];
        return parseNewsRssXml(res.body, {
          language,
          baseUrl: edition.baseUrl,
          defaultCategoryKey: feed.categoryKey,
        });
      }),
    ),
    fetchWithSafety(edition.homeUrl, { signal }).catch(() => null),
  ]);

  for (const outcome of secondaryOutcomes) {
    if (outcome.status === 'fulfilled') {
      collected.push(...outcome.value);
    }
  }

  // Enrich RSS articles with official News.lk homepage thumbnails when available (no per-article fetches).
  let enriched = collected;
  if (homeOutcome && !homeOutcome.antiBot && homeOutcome.body) {
    const extracted = extractNewsHtmlMetadata(homeOutcome.body, language, edition.baseUrl);
    enriched = collected.map((current) => {
      if (current.imageUrl) return current;
      const key = current.articleUrl.toLowerCase().replace(/\/+$/, '');
      const thumb = extracted.thumbnailsByUrl.get(key);
      return thumb ? { ...current, imageUrl: thumb } : current;
    });
    if (enriched.length === 0 && extracted.articles.length > 0) {
      enriched = [...extracted.articles];
    }
  }

  const merged = applyContentPolicy(deduplicateAndSortArticles(enriched)).slice(
    0,
    NEWS_CONFIG.maxCachedArticlesPerLanguage,
  );

  return {
    status: 'ok',
    articles: merged,
    etag: primaryResult.etag,
    lastModified: primaryResult.lastModified,
  };
}

/**
 * Loads News.lk feed for the given language with stale-while-revalidate semantics,
 * request deduplication, offline fallback, and strict Web exclusion.
 */
export async function getNewsFeed(
  language: NewsLanguage,
  options?: { force?: boolean; signal?: AbortSignal },
): Promise<NewsFeedResult> {
  if (Platform.OS === 'web') {
    return {
      articles: [],
      language,
      lastFetchedAt: null,
      offline: false,
      fromCache: false,
      sourceStatus: 'ok',
      stale: false,
    };
  }

  const force = options?.force ?? false;
  const cached = await readNewsCache(language);
  const stale = isNewsCacheStale(cached);

  if (!force && cached && !stale) {
    return {
      articles: applyContentPolicy(cached.articles),
      language,
      lastFetchedAt: cached.lastFetchedAt,
      offline: false,
      fromCache: true,
      sourceStatus: 'ok',
      stale: false,
    };
  }

  const existingInflight = inflightRequests.get(language);
  if (existingInflight) {
    return existingInflight;
  }

  const request = (async (): Promise<NewsFeedResult> => {
    try {
      const remote = await fetchRemoteEdition(
        language,
        force ? undefined : { etag: cached?.etag, lastModified: cached?.lastModified },
        options?.signal,
      );

      if (remote.status === 'bot_protection') {
        // When English www.news.lk is behind Sucuri anti-bot, serve the live official Sinhala News.lk feed.
        if (language === 'en') {
          const fallback = await fetchRemoteEdition('si', undefined, options?.signal);
          if (fallback.status === 'ok' && fallback.articles.length > 0) {
            const saved = await writeNewsCache('en', fallback.articles, {
              etag: null,
              lastModified: null,
            });
            return {
              articles: saved.articles,
              language: 'en',
              lastFetchedAt: saved.lastFetchedAt,
              offline: false,
              fromCache: false,
              sourceStatus: 'ok',
              stale: false,
            };
          }
        }
        return {
          articles: cached ? applyContentPolicy(cached.articles) : [],
          language,
          lastFetchedAt: cached?.lastFetchedAt ?? null,
          offline: false,
          fromCache: !!cached,
          sourceStatus: 'bot_protection',
          stale: true,
        };
      }

      if (remote.status === 'not_modified' && cached) {
        const refreshed = await writeNewsCache(language, cached.articles, {
          etag: remote.etag,
          lastModified: remote.lastModified,
        });
        return {
          articles: applyContentPolicy(refreshed.articles),
          language,
          lastFetchedAt: refreshed.lastFetchedAt,
          offline: false,
          fromCache: false,
          sourceStatus: 'not_modified',
          stale: false,
        };
      }

      if (remote.articles.length > 0) {
        const saved = await writeNewsCache(language, remote.articles, {
          etag: remote.etag,
          lastModified: remote.lastModified,
        });
        return {
          articles: saved.articles,
          language,
          lastFetchedAt: saved.lastFetchedAt,
          offline: false,
          fromCache: false,
          sourceStatus: 'ok',
          stale: false,
        };
      }

      // Preserve any previously valid cached articles if the remote feed returned empty.
      return {
        articles: cached ? applyContentPolicy(cached.articles) : [],
        language,
        lastFetchedAt: cached?.lastFetchedAt ?? null,
        offline: false,
        fromCache: !!cached,
        sourceStatus: 'ok',
        stale: false,
      };
    } catch (error) {
      if (cached && cached.articles.length > 0) {
        return {
          articles: applyContentPolicy(cached.articles),
          language,
          lastFetchedAt: cached.lastFetchedAt,
          offline: true,
          fromCache: true,
          sourceStatus: 'error',
          stale: true,
        };
      }
      throw error;
    }
  })();

  inflightRequests.set(language, request);
  try {
    return await request;
  } finally {
    if (inflightRequests.get(language) === request) {
      inflightRequests.delete(language);
    }
  }
}
