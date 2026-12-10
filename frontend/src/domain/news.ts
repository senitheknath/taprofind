import { z } from 'zod';

export type NewsLanguage = 'en' | 'si' | 'ta';

export type NewsCategoryKey =
  | 'all'
  | 'current_affairs'
  | 'economy_development'
  | 'district_news'
  | 'parliament'
  | 'cabinet_decisions'
  | 'press_releases'
  | 'sports'
  | 'foreign_affairs'
  | 'arts_culture'
  | 'features'
  | 'general';

export interface NewsArticle {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  articleUrl: string;
  category: string;
  categoryKey: Exclude<NewsCategoryKey, 'all'>;
  publishedAt: string | null;
  language: NewsLanguage;
  source: 'News.lk';
}

export interface NewsFeedCache {
  schemaVersion: number;
  articles: NewsArticle[];
  language: NewsLanguage;
  lastFetchedAt: number;
  etag?: string | null;
  lastModified?: string | null;
}

export type NewsSourceStatus = 'ok' | 'not_modified' | 'bot_protection' | 'error';

export interface NewsFeedResult {
  articles: NewsArticle[];
  language: NewsLanguage;
  lastFetchedAt: number | null;
  offline: boolean;
  fromCache: boolean;
  sourceStatus: NewsSourceStatus;
  stale: boolean;
}

export const NEWS_CACHE_SCHEMA_VERSION = 1;

export const NEWS_CONFIG = Object.freeze({
  cacheTTL: 30 * 60 * 1000,
  requestTimeout: 12_000,
  maxCachedArticlesPerLanguage: 100,
  initialVisibleArticles: 20,
  paginationSize: 20,
  maxRetries: 2,
  maxResponseBytes: 512 * 1024,
});

/**
 * Configurable content reuse policy for News.lk previews.
 * Can be disabled via public build-time flags if stricter link-only mode is required.
 */
export const NEWS_CONTENT_POLICY = Object.freeze({
  allowImagePreviews:
    import.meta.env.VITE_NEWS_ALLOW_IMAGE_PREVIEWS !== 'false' &&
    import.meta.env.EXPO_PUBLIC_NEWS_ALLOW_IMAGE_PREVIEWS !== 'false',
  allowDescriptionPreviews:
    import.meta.env.VITE_NEWS_ALLOW_DESCRIPTION_PREVIEWS !== 'false' &&
    import.meta.env.EXPO_PUBLIC_NEWS_ALLOW_DESCRIPTION_PREVIEWS !== 'false',
});

export interface NewsFeedEndpoint {
  url: string;
  categoryKey: Exclude<NewsCategoryKey, 'all'>;
}

export interface NewsEditionConfig {
  language: NewsLanguage;
  baseUrl: string;
  homeUrl: string;
  host: string;
  rssFeeds: readonly NewsFeedEndpoint[];
}

export const NEWS_EDITIONS: Readonly<Record<NewsLanguage, NewsEditionConfig>> = Object.freeze({
  en: {
    language: 'en',
    baseUrl: 'https://www.news.lk',
    homeUrl: 'https://www.news.lk/',
    host: 'www.news.lk',
    rssFeeds: [
      { url: 'https://www.news.lk/news?format=feed&type=rss', categoryKey: 'general' },
      { url: 'https://www.news.lk/current-affairs?format=feed&type=rss', categoryKey: 'current_affairs' },
      { url: 'https://www.news.lk/news/economy-development?format=feed&type=rss', categoryKey: 'economy_development' },
      { url: 'https://www.news.lk/cabinet-decisions?format=feed&type=rss', categoryKey: 'cabinet_decisions' },
    ],
  },
  si: {
    language: 'si',
    baseUrl: 'https://sinhala.news.lk',
    homeUrl: 'https://sinhala.news.lk/',
    host: 'sinhala.news.lk',
    rssFeeds: [
      { url: 'https://sinhala.news.lk/news?format=feed&type=rss', categoryKey: 'general' },
      { url: 'https://sinhala.news.lk/current-affairs?format=feed&type=rss', categoryKey: 'current_affairs' },
      { url: 'https://sinhala.news.lk/news/economy-development?format=feed&type=rss', categoryKey: 'economy_development' },
      { url: 'https://sinhala.news.lk/news/district-news?format=feed&type=rss', categoryKey: 'district_news' },
      { url: 'https://sinhala.news.lk/parliament?format=feed&type=rss', categoryKey: 'parliament' },
      { url: 'https://sinhala.news.lk/cabinet-decisions?format=feed&type=rss', categoryKey: 'cabinet_decisions' },
      { url: 'https://sinhala.news.lk/press-release?format=feed&type=rss', categoryKey: 'press_releases' },
      { url: 'https://sinhala.news.lk/news/sports?format=feed&type=rss', categoryKey: 'sports' },
    ],
  },
  ta: {
    language: 'ta',
    baseUrl: 'https://tamil.news.lk',
    homeUrl: 'https://tamil.news.lk/',
    host: 'tamil.news.lk',
    rssFeeds: [
      { url: 'https://tamil.news.lk/news?format=feed&type=rss', categoryKey: 'general' },
      { url: 'https://tamil.news.lk/current-affairs?format=feed&type=rss', categoryKey: 'current_affairs' },
      { url: 'https://tamil.news.lk/news/economy-development?format=feed&type=rss', categoryKey: 'economy_development' },
      { url: 'https://tamil.news.lk/news/district-news?format=feed&type=rss', categoryKey: 'district_news' },
      { url: 'https://tamil.news.lk/parliament?format=feed&type=rss', categoryKey: 'parliament' },
      { url: 'https://tamil.news.lk/cabinet-decisions?format=feed&type=rss', categoryKey: 'cabinet_decisions' },
      { url: 'https://tamil.news.lk/press-release?format=feed&type=rss', categoryKey: 'press_releases' },
      { url: 'https://tamil.news.lk/news/sports?format=feed&type=rss', categoryKey: 'sports' },
    ],
  },
});

export function getNewsEdition(language: NewsLanguage): NewsEditionConfig {
  switch (language) {
    case 'si':
      return NEWS_EDITIONS.si;
    case 'ta':
      return NEWS_EDITIONS.ta;
    case 'en':
    default:
      return NEWS_EDITIONS.en;
  }
}

export const newsLanguageSchema = z.enum(['en', 'si', 'ta']);

export const newsCategoryKeySchema = z.enum([
  'current_affairs',
  'economy_development',
  'district_news',
  'parliament',
  'cabinet_decisions',
  'press_releases',
  'sports',
  'foreign_affairs',
  'arts_culture',
  'features',
  'general',
]);

export const newsArticleSchema = z.object({
  id: z.string().min(1).max(128),
  title: z.string().min(1).max(300),
  description: z.string().max(500).nullable(),
  imageUrl: z.string().max(2048).nullable(),
  articleUrl: z.string().min(1).max(2048),
  category: z.string().min(1).max(120),
  categoryKey: newsCategoryKeySchema,
  publishedAt: z.string().datetime().nullable(),
  language: newsLanguageSchema,
  source: z.literal('News.lk'),
}).strict();

export const newsFeedCacheSchema = z.object({
  schemaVersion: z.literal(NEWS_CACHE_SCHEMA_VERSION),
  articles: z.array(newsArticleSchema).max(NEWS_CONFIG.maxCachedArticlesPerLanguage),
  language: newsLanguageSchema,
  lastFetchedAt: z.number().int().nonnegative(),
  etag: z.string().max(256).nullable().optional(),
  lastModified: z.string().max(128).nullable().optional(),
}).strict();

export const newsBookmarksSchema = z.object({
  schemaVersion: z.literal(NEWS_CACHE_SCHEMA_VERSION),
  items: z.array(newsArticleSchema).max(200),
}).strict();
