import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NEWS_CACHE_SCHEMA_VERSION,
  NEWS_CONFIG,
  newsFeedCacheSchema,
  type NewsArticle,
  type NewsFeedCache,
  type NewsLanguage,
} from '@/domain/news';

const FEED_KEY_PREFIX = 'taprofind:news:v1:feed:';
const keyFor = (language: NewsLanguage) => `${FEED_KEY_PREFIX}${language}`;

export async function readNewsCache(language: NewsLanguage): Promise<NewsFeedCache | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(language));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const checked = newsFeedCacheSchema.safeParse(parsed);
    if (!checked.success) {
      // Recover cleanly from corrupt or older-schema cache entries.
      await AsyncStorage.removeItem(keyFor(language)).catch(() => undefined);
      return null;
    }
    if (checked.data.language !== language) return null;
    return checked.data;
  } catch {
    await AsyncStorage.removeItem(keyFor(language)).catch(() => undefined);
    return null;
  }
}

export async function writeNewsCache(
  language: NewsLanguage,
  articles: readonly NewsArticle[],
  meta?: { etag?: string | null; lastModified?: string | null; fetchedAt?: number },
): Promise<NewsFeedCache> {
  const payload: NewsFeedCache = {
    schemaVersion: NEWS_CACHE_SCHEMA_VERSION,
    language,
    articles: articles
      .filter((item) => item.language === language || (language === 'en' && item.language === 'si'))
      .slice(0, NEWS_CONFIG.maxCachedArticlesPerLanguage),
    lastFetchedAt: meta?.fetchedAt ?? Date.now(),
    etag: meta?.etag ?? null,
    lastModified: meta?.lastModified ?? null,
  };

  const validated = newsFeedCacheSchema.parse(payload);
  try {
    await AsyncStorage.setItem(keyFor(language), JSON.stringify(validated));
  } catch {
    // Non-fatal: in-memory query cache continues serving this session.
  }
  return validated;
}

export function isNewsCacheStale(cache: NewsFeedCache | null, nowMs = Date.now()): boolean {
  if (!cache) return true;
  return nowMs - cache.lastFetchedAt >= NEWS_CONFIG.cacheTTL;
}
