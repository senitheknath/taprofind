import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NEWS_CACHE_SCHEMA_VERSION,
  newsArticleSchema,
  newsBookmarksSchema,
  type NewsArticle,
} from '@/domain/news';

const BOOKMARKS_KEY = 'taprofind:news:v1:bookmarks';
const MAX_BOOKMARKS = 200;

let writeQueue = Promise.resolve();

export function flushNewsBookmarkWrites() {
  return writeQueue.catch(() => undefined);
}

export async function readNewsBookmarks(): Promise<NewsArticle[]> {
  try {
    const raw = await AsyncStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const checked = newsBookmarksSchema.safeParse(parsed);
    if (!checked.success) {
      await AsyncStorage.removeItem(BOOKMARKS_KEY).catch(() => undefined);
      return [];
    }
    return checked.data.items;
  } catch {
    await AsyncStorage.removeItem(BOOKMARKS_KEY).catch(() => undefined);
    return [];
  }
}

async function persistBookmarks(items: NewsArticle[]): Promise<NewsArticle[]> {
  const trimmed = items.slice(0, MAX_BOOKMARKS);
  const payload = newsBookmarksSchema.parse({
    schemaVersion: NEWS_CACHE_SCHEMA_VERSION,
    items: trimmed,
  });
  await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(payload));
  return payload.items;
}

export function addNewsBookmark(article: NewsArticle): Promise<NewsArticle[]> {
  const checked = newsArticleSchema.parse(article);
  const operation = writeQueue.catch(() => undefined).then(async () => {
    const existing = await readNewsBookmarks();
    const deduped = [checked, ...existing.filter((item) => item.id !== checked.id)];
    return persistBookmarks(deduped);
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export function removeNewsBookmark(articleId: string): Promise<NewsArticle[]> {
  const operation = writeQueue.catch(() => undefined).then(async () => {
    const existing = await readNewsBookmarks();
    const next = existing.filter((item) => item.id !== articleId);
    return persistBookmarks(next);
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export function toggleNewsBookmark(article: NewsArticle): Promise<{ saved: boolean; items: NewsArticle[] }> {
  const checked = newsArticleSchema.parse(article);
  const operation = writeQueue.catch(() => undefined).then(async () => {
    const existing = await readNewsBookmarks();
    const exists = existing.some((item) => item.id === checked.id);
    const next = exists
      ? existing.filter((item) => item.id !== checked.id)
      : [checked, ...existing];
    const items = await persistBookmarks(next);
    return { saved: !exists, items };
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}
