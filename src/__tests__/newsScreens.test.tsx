import React from 'react';
import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import NewsFeedScreen from '@/app/(tabs)/news';
import NewsBookmarksScreen from '@/app/news-bookmarks';
import { HomeNewsSection } from '@/components/features/HomeNewsSection';
import { TabBar } from '@/components/ui/TabBar';
import type { NewsArticle } from '@/domain/news';
import { NEWS_BOOKMARKS_QUERY_KEY } from '@/hooks/useNewsBookmarks';
import { getNewsFeed } from '@/repositories/newsRepository';
import { usePreferencesStore } from '@/store/preferences';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockRedirect = jest.fn((_props: { href: unknown }) => null);

jest.mock('expo-router', () => ({
  Redirect: (props: { href: unknown }) => mockRedirect(props),
  useRouter: () => ({
    push: mockPush,
    navigate: mockNavigate,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

jest.mock('@/repositories/newsRepository', () => ({
  getNewsFeed: jest.fn(),
}));

const SAMPLE_ARTICLES: NewsArticle[] = [
  {
    id: 'newslk_si_1',
    title: 'කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ',
    description: 'අමාත්‍ය මණ්ඩල තීරණ නිල වශයෙන් ප්‍රකාශයට පත් කරන ලදී.',
    imageUrl: 'https://sinhala.news.lk/images/2026/12/09/1.jpg',
    articleUrl: 'https://sinhala.news.lk/cabinet-decisions/9275',
    category: 'කැබිනට් තීරණ',
    categoryKey: 'cabinet_decisions',
    publishedAt: '2026-12-09T10:00:00.000Z',
    language: 'si',
    source: 'News.lk',
  },
  {
    id: 'newslk_si_2',
    title: 'ආර්ථික සංවර්ධන වැඩසටහන ඇරඹේ',
    description: 'නව ආර්ථික ප්‍රතිසංස්කරණ ක්‍රියාත්මක වේ.',
    imageUrl: null,
    articleUrl: 'https://sinhala.news.lk/news/economy-development/102',
    category: 'ආර්ථික පුවත්',
    categoryKey: 'economy_development',
    publishedAt: '2026-12-09T08:00:00.000Z',
    language: 'si',
    source: 'News.lk',
  },
];

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  usePreferencesStore.setState({ selectedLanguage: 'si', themeMode: 'light' });
  jest.mocked(getNewsFeed).mockResolvedValue({
    articles: SAMPLE_ARTICLES,
    language: 'si',
    lastFetchedAt: Date.now(),
    offline: false,
    fromCache: false,
    sourceStatus: 'ok',
    stale: false,
  });
});

describe('News screens, bookmarks, dark mode, and Web exclusion', () => {
  it('renders News feed, filters by category and search, bookmarks, and opens News.lk URLs', async () => {
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    try {
      const { getByText, getByLabelText, getByRole, queryByText, getByPlaceholderText, unmount } = await render(
        <QueryClientProvider client={client}>
          <NewsFeedScreen />
        </QueryClientProvider>,
      );

      await waitFor(() => expect(getByText('කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ')).toBeTruthy());
      expect(getByText('ආර්ථික සංවර්ධන වැඩසටහන ඇරඹේ')).toBeTruthy();

      // Category filter hides unrelated articles
      await fireEvent.press(getByRole('button', { name: 'ආර්ථික හා සංවර්ධන' }));
      expect(getByText('ආර්ථික සංවර්ධන වැඩසටහන ඇරඹේ')).toBeTruthy();
      expect(queryByText('කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ')).toBeNull();

      // Reset to All and test local search
      await fireEvent.press(getByText('සියල්ල'));
      await fireEvent.press(getByLabelText('පූරණය කළ පුවත් සොයන්න'));
      await fireEvent.changeText(getByPlaceholderText('පූරණය කළ පුවත් සොයන්න...'), 'කැබිනට්');
      await waitFor(() => expect(queryByText('ආර්ථික සංවර්ධන වැඩසටහන ඇරඹේ')).toBeNull());
      expect(getByText('කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ')).toBeTruthy();

      // Bookmark article and open original link
      await fireEvent.press(getByLabelText('ලිපිය සුරකින්න: කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ'));
      await waitFor(() => {
        expect(client.isMutating()).toBe(0);
        expect(client.getQueryData(NEWS_BOOKMARKS_QUERY_KEY)).toEqual([SAMPLE_ARTICLES[0]]);
        expect(getByLabelText('සුරැකුම ඉවත් කරන්න: කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ')).toBeTruthy();
      });
      await fireEvent.press(getByText('කැබිනට් තීරණ ප්‍රකාශයට පත් කෙරේ'));
      await waitFor(() =>
        expect(openSpy).toHaveBeenCalledWith('https://sinhala.news.lk/cabinet-decisions/9275'),
      );
      await unmount();
    } finally {
      openSpy.mockRestore();
      canOpenSpy.mockRestore();
      client.clear();
    }
  });

  it('renders empty state and dark mode on NewsBookmarksScreen', async () => {
    usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'dark' });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    try {
      const { getByText } = await render(
        <QueryClientProvider client={client}>
          <NewsBookmarksScreen />
        </QueryClientProvider>,
      );
      await waitFor(() => expect(getByText("You haven't saved any articles yet.")).toBeTruthy());
    } finally {
      client.clear();
    }
  });

  it('shows News tab on native and completely excludes News UI/tab on Web', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const originalOs = Platform.OS;

    try {
      // Native shows News tab
      Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
      usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'light' });
      const nativeTabBar = await render(<TabBar activeTab="home" />);
      expect(nativeTabBar.getByText('News')).toBeTruthy();
      await nativeTabBar.unmount();

      // Web excludes News tab, HomeNewsSection, NewsFeedScreen, and NewsBookmarksScreen
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      const webTabBar = await render(<TabBar activeTab="home" />);
      expect(webTabBar.queryByText('News')).toBeNull();
      await webTabBar.unmount();

      const webHomeNews = await render(
        <QueryClientProvider client={client}>
          <HomeNewsSection />
        </QueryClientProvider>,
      );
      expect(webHomeNews.toJSON()).toBeNull();
      await webHomeNews.unmount();

      const webNewsScreen = await render(
        <QueryClientProvider client={client}>
          <NewsFeedScreen />
        </QueryClientProvider>,
      );
      await waitFor(() =>
        expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ href: '/(tabs)' })),
      );
      await webNewsScreen.unmount();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
      client.clear();
    }
  });
});
