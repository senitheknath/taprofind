import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAccountCache } from '@/cache/persistentCache';
import { flushRecentGuides, readRecentGuides, rememberGuide } from '@/cache/recentGuides';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('recentGuides cache', () => {
  it('stores recent guides per locale, deduplicates, orders newest-first, and caps at 10', async () => {
    for (let idx = 1; idx <= 12; idx += 1) {
      await rememberGuide('citizen-1', {
        catalogId: `gd_item_${idx}`,
        categoryId: 'identity',
        locale: 'en',
        title: `English Guide ${idx}`,
        agencyName: 'Department of Registration',
      });
    }
    await rememberGuide('citizen-1', {
      catalogId: 'gd_item_5',
      categoryId: 'identity',
      locale: 'en',
      title: 'English Guide 5 Updated',
      agencyName: 'Department of Registration',
    });
    await rememberGuide('citizen-1', {
      catalogId: 'gd_si_1',
      categoryId: 'identity',
      locale: 'si',
      title: 'සිංහල මාර්ගෝපදේශය',
      agencyName: 'රාජ්‍ය දෙපාර්තමේන්තුව',
    });
    await flushRecentGuides();

    const enGuides = await readRecentGuides('citizen-1', 'en');
    expect(enGuides).toHaveLength(10);
    expect(enGuides[0]?.catalogId).toBe('gd_item_5');
    expect(enGuides[0]?.title).toBe('English Guide 5 Updated');
    expect(enGuides[1]?.catalogId).toBe('gd_item_12');
    expect(enGuides.every((entry) => entry.locale === 'en')).toBe(true);

    const siGuides = await readRecentGuides('citizen-1', 'si');
    expect(siGuides).toHaveLength(1);
    expect(siGuides[0]?.catalogId).toBe('gd_si_1');

    // Tamil has no entries yet and must not leak English or Sinhala titles.
    expect(await readRecentGuides('citizen-1', 'ta')).toEqual([]);
  });

  it('ignores invalid entries and clears all locales on account cache purge', async () => {
    await rememberGuide('citizen-2', {
      catalogId: 'INVALID ID!',
      categoryId: 'identity',
      locale: 'en',
      title: 'Bad',
      agencyName: 'Agency',
    });
    await rememberGuide('citizen-2', {
      catalogId: 'gd_valid_en',
      categoryId: 'identity',
      locale: 'en',
      title: 'Valid English',
      agencyName: 'Agency',
    });
    await rememberGuide('citizen-2', {
      catalogId: 'gd_valid_ta',
      categoryId: 'identity',
      locale: 'ta',
      title: 'செல்லுபடியாகும் தமிழ்',
      agencyName: 'Agency',
    });
    await flushRecentGuides();

    expect(await readRecentGuides('citizen-2', 'en')).toHaveLength(1);
    expect(await readRecentGuides('citizen-2', 'ta')).toHaveLength(1);

    await clearAccountCache('citizen-2');
    expect(await readRecentGuides('citizen-2', 'en')).toEqual([]);
    expect(await readRecentGuides('citizen-2', 'ta')).toEqual([]);
  });
});
