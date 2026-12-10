import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { idSchema, languageSchema } from '@/domain/public';
import type { LanguageCode } from '@/domain/types';

const recentGuideSchema = z.object({
  catalogId: idSchema,
  categoryId: idSchema,
  locale: languageSchema,
  title: z.string().min(1).max(200),
  agencyName: z.string().max(160),
  viewedAt: z.number().int().nonnegative(),
});

export type RecentGuide = z.infer<typeof recentGuideSchema>;

const MAX_RECENT_GUIDES = 10;
const keyFor = (uid: string, locale: LanguageCode) =>
  'taprofind:content:v1:' + uid + ':recentGuides:' + locale;

export async function readRecentGuides(uid: string, locale: LanguageCode): Promise<RecentGuide[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(uid, locale));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: RecentGuide[] = [];
    for (const entry of parsed) {
      const checked = recentGuideSchema.safeParse(entry);
      if (checked.success && checked.data.locale === locale) items.push(checked.data);
      if (items.length >= MAX_RECENT_GUIDES) break;
    }
    return items;
  } catch {
    return [];
  }
}

let writeQueue = Promise.resolve();

export function flushRecentGuides() {
  return writeQueue.catch(() => undefined);
}

export function rememberGuide(
  uid: string,
  guide: Omit<RecentGuide, 'viewedAt'>,
) {
  const checked = recentGuideSchema.safeParse({
    ...guide,
    title: guide.title.trim().slice(0, 200),
    agencyName: guide.agencyName.trim().slice(0, 160),
    viewedAt: Date.now(),
  });
  if (!checked.success) return Promise.resolve();

  const { locale } = checked.data;
  writeQueue = writeQueue.catch(() => undefined).then(async () => {
    const existing = await readRecentGuides(uid, locale);
    const next = [
      checked.data,
      ...existing.filter((item) => item.catalogId !== checked.data.catalogId),
    ].slice(0, MAX_RECENT_GUIDES);
    await AsyncStorage.setItem(keyFor(uid, locale), JSON.stringify(next));
  });
  return writeQueue;
}
