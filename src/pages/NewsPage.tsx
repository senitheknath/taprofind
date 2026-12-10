import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsCard } from '@/components/features/NewsCard';
import { NewsCategoryFilter } from '@/components/features/NewsCategoryFilter';
import { NewsSkeleton } from '@/components/features/NewsSkeleton';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import {
  getNewsEdition,
  NEWS_CONFIG,
  type NewsArticle,
  type NewsCategoryKey,
  type NewsLanguage,
} from '@/domain/news';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useNewsFeed } from '@/hooks/useNewsFeed';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme } from '@/theme/useTheme';
import { formatNewsDate } from '@/utils/formatNewsDate';
import { haptics } from '@/utils/haptics';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

const CATEGORY_ORDER: readonly Exclude<NewsCategoryKey, 'all'>[] = [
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
];

export default function NewsPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const appLanguage = usePreferencesStore((s) => s.selectedLanguage);

  const [editionOverride, setEditionOverride] = useState<NewsLanguage | null>(null);
  const [prevAppLanguage, setPrevAppLanguage] = useState(appLanguage);
  if (appLanguage !== prevAppLanguage) {
    setPrevAppLanguage(appLanguage);
    setEditionOverride(null);
  }

  const activeLanguage: NewsLanguage = editionOverride ?? appLanguage;
  const feed = useNewsFeed(activeLanguage);
  const bookmarks = useNewsBookmarks();

  const [selectedCategory, setSelectedCategory] = useState<NewsCategoryKey>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(NEWS_CONFIG.initialVisibleArticles);
  const [prevLanguage, setPrevLanguage] = useState<NewsLanguage>(activeLanguage);

  if (activeLanguage !== prevLanguage) {
    setPrevLanguage(activeLanguage);
    setSelectedCategory('all');
    setVisibleCount(NEWS_CONFIG.initialVisibleArticles);
  }

  const debouncedQuery = useDebouncedValue(searchInput, 200);
  const normalizedQuery = debouncedQuery.normalize('NFC').trim().toLowerCase();

  const availableCategories = useMemo(() => {
    const present = new Set(feed.articles.map((item) => item.categoryKey));
    return CATEGORY_ORDER.filter((cat) => present.has(cat));
  }, [feed.articles]);

  const effectiveCategory: NewsCategoryKey =
    selectedCategory !== 'all' && availableCategories.includes(selectedCategory)
      ? selectedCategory
      : 'all';

  const filteredArticles = useMemo(() => {
    return feed.articles.filter((article) => {
      if (effectiveCategory !== 'all' && article.categoryKey !== effectiveCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const categoryLabel = strings.news.categories[article.categoryKey] ?? article.category;
      const haystack = [article.title, article.description ?? '', categoryLabel, article.category]
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [effectiveCategory, feed.articles, normalizedQuery, strings.news.categories]);

  const displayedArticles = useMemo(
    () => filteredArticles.slice(0, visibleCount),
    [filteredArticles, visibleCount],
  );

  const hasMoreLocal = displayedArticles.length < filteredArticles.length;

  const handleRefresh = useCallback(() => {
    void feed.refresh().catch(() => undefined);
  }, [feed]);

  const handleOpenArticle = useCallback(
    (article: NewsArticle) => {
      void safeOpenNewsUrl(article.articleUrl).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenOfficialPortal = useCallback(() => {
    const targetUrl = getNewsEdition(activeLanguage).homeUrl;
    void safeOpenNewsUrl(targetUrl).then((opened) => {
      if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
    });
  }, [activeLanguage, strings.data.linkUnavailable]);

  const lastUpdatedLabel = useMemo(() => {
    if (!feed.lastFetchedAt) return null;
    const formatted = formatNewsDate(new Date(feed.lastFetchedAt).toISOString(), strings.news.time);
    return formatted ? formatString(strings.news.lastUpdated, { time: formatted }) : null;
  }, [feed.lastFetchedAt, strings.news.lastUpdated, strings.news.time]);

  return (
    <div className="flex flex-1 flex-col pb-32" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 pt-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4">
          <div className="min-w-0 flex-1">
            <h1
              className="font-semibold"
              style={{ ...theme.typography.largeTitle, color: theme.colors.textPrimary }}
            >
              {strings.news.headerTitle}
            </h1>
            <p className="text-xs" style={{ color: theme.colors.textMuted }}>
              {strings.news.sourceAttribution}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefresh}
              aria-label={strings.common.retry}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <Icon name="RotateCw" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.selection();
                setSearchOpen((prev) => {
                  if (prev) setSearchInput('');
                  return !prev;
                });
              }}
              aria-label={strings.news.toggleSearchA11y}
              aria-expanded={searchOpen}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
              style={{
                backgroundColor: searchOpen ? theme.colors.actionPrimary : theme.colors.bgSurface,
                borderColor: searchOpen ? theme.colors.actionPrimary : theme.colors.borderSubtle,
              }}
            >
              <Icon
                name={searchOpen ? 'Close' : 'Search'}
                size={theme.sizes.iconSm}
                color={searchOpen ? theme.colors.textOnPrimary : theme.colors.textPrimary}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.selection();
                navigate('/news-bookmarks');
              }}
              aria-label={strings.news.openBookmarksA11y}
              className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <Icon name="Bookmark" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
              {bookmarks.count > 0 ? (
                <span
                  className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                  style={{
                    backgroundColor: theme.colors.actionPrimary,
                    color: theme.colors.textOnPrimary,
                  }}
                >
                  {bookmarks.count > 99 ? '99+' : bookmarks.count}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {/* Expandable Search */}
        {searchOpen ? (
          <div className="flex flex-col gap-1 px-4 pb-1">
            <div
              className="flex min-h-[44px] items-center gap-2 rounded-2xl border pr-1 pl-3"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={strings.news.searchPlaceholder}
                maxLength={MAX_QUERY_LENGTH}
                aria-label={strings.news.searchPlaceholder}
                className="min-h-[44px] flex-1 bg-transparent text-[15px] outline-none"
                style={{ color: theme.colors.textPrimary }}
              />
              {searchInput.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label={strings.news.clearSearchA11y}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center"
                >
                  <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
                </button>
              ) : null}
            </div>
            <p className="px-1 text-xs" style={{ color: theme.colors.textMuted }}>
              {strings.news.searchScopeHint}
            </p>
          </div>
        ) : null}

        {/* Category Filter */}
        <NewsCategoryFilter
          availableCategories={availableCategories}
          selected={effectiveCategory}
          onSelect={(category) => {
            setSelectedCategory(category);
            setVisibleCount(NEWS_CONFIG.initialVisibleArticles);
          }}
        />

        {/* Status / Content */}
        <div className="flex flex-col gap-3 px-4 pt-1">
          {feed.offline ? (
            <div
              className="flex items-center gap-2.5 rounded-[14px] px-3 py-2"
              style={{ backgroundColor: theme.colors.semanticWarningBg }}
            >
              <Icon name="WifiOff" size={theme.sizes.iconSm} color={theme.colors.semanticWarning} />
              <div className="flex-1">
                <p className="text-xs font-semibold" style={{ color: theme.colors.semanticWarning }}>
                  {strings.news.offlineBanner}
                </p>
                {lastUpdatedLabel ? (
                  <p className="text-xs" style={{ color: theme.colors.semanticWarning }}>
                    {lastUpdatedLabel}
                  </p>
                ) : null}
              </div>
            </div>
          ) : lastUpdatedLabel && displayedArticles.length > 0 ? (
            <p className="text-xs" style={{ color: theme.colors.textMuted }}>
              {lastUpdatedLabel}
            </p>
          ) : null}

          {feed.isPending ? <NewsSkeleton count={5} /> : null}

          {feed.sourceStatus === 'bot_protection' && displayedArticles.length === 0 ? (
            <div
              className="flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <div
                className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.brand100 }}
              >
                <Icon name="Newspaper" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
              </div>
              <p className="max-w-md text-[15px]" style={{ color: theme.colors.textSecondary }}>
                {strings.news.sourceRestricted}
              </p>
              <div className="flex w-full max-w-sm flex-col gap-2">
                <Button
                  label={strings.news.openOfficialSite}
                  iconName="ExternalLink"
                  pill
                  onPress={handleOpenOfficialPortal}
                />
                {activeLanguage !== 'si' ? (
                  <Button
                    label={strings.news.viewSinhalaEdition}
                    variant="secondary"
                    pill
                    onPress={() => setEditionOverride('si')}
                  />
                ) : null}
                {activeLanguage !== 'ta' ? (
                  <Button
                    label={strings.news.viewTamilEdition}
                    variant="secondary"
                    pill
                    onPress={() => setEditionOverride('ta')}
                  />
                ) : null}
                {activeLanguage !== 'en' ? (
                  <Button
                    label={strings.news.viewEnglishEdition}
                    variant="secondary"
                    pill
                    onPress={() => setEditionOverride('en')}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {feed.isError && displayedArticles.length === 0 ? (
            <div
              className="flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <div
                className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
                style={{ backgroundColor: theme.colors.brand100 }}
              >
                <Icon name="Newspaper" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
              </div>
              <p className="text-base font-semibold" style={{ color: theme.colors.textPrimary }}>
                {strings.news.headerTitle}
              </p>
              <p className="max-w-md text-[14px] leading-5" style={{ color: theme.colors.textSecondary }}>
                {strings.news.sourceRestricted}
              </p>
              <div className="flex w-full max-w-sm flex-col gap-2 pt-1">
                <Button
                  label={strings.news.openOfficialSite}
                  iconName="ExternalLink"
                  pill
                  onPress={handleOpenOfficialPortal}
                />
                <div className="grid grid-cols-3 gap-2">
                  {(['en', 'si', 'ta'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        void safeOpenNewsUrl(getNewsEdition(lang).homeUrl);
                      }}
                      className="min-h-[40px] cursor-pointer rounded-full border px-3 text-xs font-semibold transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: theme.colors.bgField,
                        borderColor: theme.colors.borderSubtle,
                        color: theme.colors.textPrimary,
                      }}
                    >
                      {lang === 'en' ? 'English' : lang === 'si' ? 'සිංහල' : 'தமிழ்'}
                    </button>
                  ))}
                </div>
                <Button
                  label={strings.common.retry}
                  variant="secondary"
                  iconName="RotateCw"
                  pill
                  onPress={handleRefresh}
                />
              </div>
            </div>
          ) : null}

          {displayedArticles.length > 0 ? (
            <div
              className="overflow-hidden rounded-3xl border"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              {displayedArticles.map((article, idx) => (
                <div key={article.id}>
                  <NewsCard
                    article={article}
                    bookmarked={bookmarks.isBookmarked(article.id)}
                    onPress={handleOpenArticle}
                    onToggleBookmark={bookmarks.toggle}
                  />
                  {idx < displayedArticles.length - 1 ? (
                    <div
                      className="ml-4 h-px"
                      style={{ backgroundColor: theme.colors.borderSubtle }}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          ) : !feed.isPending && !feed.isError && feed.sourceStatus !== 'bot_protection' ? (
            <div
              className="flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <p className="text-[15px]" style={{ color: theme.colors.textSecondary }}>
                {normalizedQuery ? strings.news.emptySearch : strings.news.emptyFeed}
              </p>
              {!normalizedQuery && activeLanguage !== 'en' ? (
                <Button
                  label={strings.news.viewEnglishEdition}
                  variant="secondary"
                  pill
                  fullWidth={false}
                  onPress={() => setEditionOverride('en')}
                />
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col items-center gap-3 pt-2">
            {hasMoreLocal ? (
              <Button
                label={strings.news.loadMore}
                variant="secondary"
                pill
                fullWidth={false}
                onPress={() => setVisibleCount((prev) => prev + NEWS_CONFIG.paginationSize)}
              />
            ) : null}
            <p className="text-center text-xs" style={{ color: theme.colors.textMuted }}>
              {strings.news.departmentAttribution}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
