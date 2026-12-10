import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { PageFooter } from '@/components/ui/PageFooter';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { CatalogSortDirection } from '@/domain/types';
import { isIsoDateString } from '@/domain/verification';
import { useCategories } from '@/hooks/useCategories';
import { useOpenService } from '@/hooks/useOpenService';
import { useSaved } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';
import { resolveCategoryIcon } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

type GuidesTab = 'all' | 'saved';

export default function CategoriesPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') ?? undefined;
  const { user } = useAuth();
  const openService = useOpenService();

  const [activeSegment, setActiveSegment] = useState<GuidesTab>(tab === 'saved' ? 'saved' : 'all');
  const [prevTabParam, setPrevTabParam] = useState(tab);
  if (tab !== prevTabParam) {
    setPrevTabParam(tab);
    if (tab === 'saved' || tab === 'all') {
      setActiveSegment(tab);
    }
  }
  const [sortDir, setSortDir] = useState<CatalogSortDirection>('asc');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftSort, setDraftSort] = useState<CatalogSortDirection>('asc');

  const categoriesResult = useCategories();
  const savedResult = useSaved();

  const sortedCategories = useMemo(() => {
    const raw = categoriesResult.data ?? [];
    if (sortDir === 'desc') {
      return [...raw].sort((a, b) => b.name.localeCompare(a.name));
    }
    return raw;
  }, [categoriesResult.data, sortDir]);

  const openFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort(sortDir);
    setSheetOpen(true);
  }, [sortDir]);

  const applyFilterSheet = useCallback(() => {
    haptics.selection();
    setSortDir(draftSort);
    setSheetOpen(false);
  }, [draftSort]);

  const resetFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort('asc');
    setSortDir('asc');
    setSheetOpen(false);
  }, []);

  const handleRefresh = useCallback(() => {
    if (activeSegment === 'saved') {
      void savedResult.refresh().catch(() => undefined);
      return;
    }
    void categoriesResult.refresh().catch(() => undefined);
  }, [activeSegment, categoriesResult, savedResult]);

  const activeFilterCount = sortDir !== 'asc' ? 1 : 0;

  return (
    <div className="flex flex-1 flex-col pb-32" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 pt-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <h1
            className="flex-1 font-semibold"
            style={{ ...theme.typography.largeTitle, color: theme.colors.textPrimary }}
          >
            {strings.search.filters.guide}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                haptics.selection();
                navigate('/search');
              }}
              aria-label={strings.header.openSearchA11y}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
            </button>
            {activeSegment === 'all' ? (
              <button
                type="button"
                onClick={openFilterSheet}
                aria-label={strings.header.filterA11y}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: theme.colors.bgSurface,
                  borderColor: theme.colors.borderSubtle,
                  color: theme.colors.textPrimary,
                }}
              >
                <Icon name="Sliders" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
                <span>
                  {activeFilterCount > 0
                    ? formatString(strings.search.filterWithCount, {
                        label: strings.search.filterLabel,
                        count: activeFilterCount,
                      })
                    : strings.search.filterLabel}
                </span>
              </button>
            ) : null}
          </div>
        </div>

        {/* 2-Tab Pill Segmented Bar */}
        <div
          role="tablist"
          className="flex items-center gap-1 rounded-full border p-1"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          {(['all', 'saved'] as const).map((seg) => {
            const active = activeSegment === seg;
            const label = seg === 'all' ? strings.search.filters.all : strings.tabs.saved;
            return (
              <button
                key={seg}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptics.selection();
                  setActiveSegment(seg);
                }}
                className="min-h-[40px] flex-1 cursor-pointer rounded-full px-4 text-[13px] transition-colors"
                style={{
                  backgroundColor: active ? theme.colors.actionPrimary : 'transparent',
                  color: active ? theme.colors.textOnPrimary : theme.colors.textMuted,
                  fontWeight: active ? 600 : 500,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {activeSegment === 'all' ? (
          <div className="flex flex-col gap-3 pt-1">
            <DataState
              error={categoriesResult.error}
              onRetry={handleRefresh}
              offline={categoriesResult.resource?.offline}
            />

            {categoriesResult.isPending ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 rounded-3xl p-4"
                    style={{ backgroundColor: theme.colors.bgSurface }}
                  >
                    <Skeleton width="55%" height={18} />
                    <Skeleton width="35%" height={14} />
                  </div>
                ))}
              </div>
            ) : sortedCategories.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {sortedCategories.map((category) => {
                  const countLabel = formatString(strings.categories.guideCountLabel, {
                    count: category.guideCount,
                  });
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        haptics.selection();
                        navigate(`/category/${encodeURIComponent(category.id)}`);
                      }}
                      aria-label={`${category.name}, ${countLabel}`}
                      className="flex cursor-pointer items-center gap-3 rounded-3xl border p-4 text-left transition-opacity hover:opacity-85"
                      style={{
                        backgroundColor: theme.colors.bgSurface,
                        borderColor: theme.colors.borderSubtle,
                      }}
                    >
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: theme.colors.brand100 }}
                      >
                        <Icon
                          name={resolveCategoryIcon(category.id, category.iconName)}
                          size={theme.sizes.iconMd}
                          color={theme.colors.actionPrimary}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate text-base font-semibold"
                          style={{ color: theme.colors.textPrimary }}
                        >
                          {category.name}
                        </p>
                        <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                          {countLabel}
                        </p>
                      </div>
                      <Icon
                        name="ChevronRight"
                        size={theme.sizes.iconSm}
                        color={theme.colors.textMuted}
                      />
                    </button>
                  );
                })}
              </div>
            ) : !categoriesResult.error ? (
              <DataState empty />
            ) : null}
          </div>
        ) : !user ? (
          <div
            className="mt-1 flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <div
              className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
              style={{ backgroundColor: theme.colors.brand100 }}
            >
              <Icon name="Bookmark" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
            </div>
            <h2 className="text-lg font-medium" style={{ color: theme.colors.textPrimary }}>
              {strings.saved.headerTitle}
            </h2>
            <p className="max-w-md text-[15px]" style={{ color: theme.colors.textMuted }}>
              {strings.auth.guestPromptSaved}
            </p>
            <Button
              label={strings.auth.googleButton}
              iconName="User"
              pill
              fullWidth={false}
              onPress={() => navigate('/welcome')}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-1">
            <DataState
              error={savedResult.error}
              offline={savedResult.offline}
              onRetry={savedResult.refresh}
            />
            <DataState
              error={savedResult.remove.error}
              onRetry={() => {
                if (savedResult.remove.variables) {
                  savedResult.remove.mutate(savedResult.remove.variables);
                }
              }}
            />

            {savedResult.isPending ? (
              <div className="flex flex-col gap-3">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 rounded-3xl p-4"
                    style={{ backgroundColor: theme.colors.bgSurface }}
                  >
                    <Skeleton width="60%" height={18} />
                    <Skeleton width="45%" height={14} />
                  </div>
                ))}
              </div>
            ) : savedResult.items.length > 0 ? (
              <div className="flex flex-col gap-3">
                {savedResult.items.map((item) => {
                  const iconName = resolveCategoryIcon(item.categoryId);
                  const verifiedBadge = isIsoDateString(item.lastVerified)
                    ? formatString(strings.guide.verifiedDateLabel, { date: item.lastVerified })
                    : undefined;
                  const subtitle = [item.agencyName || item.sourceDomain, verifiedBadge]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={item.catalogId}
                      className="flex items-center gap-2 rounded-3xl border py-3 pr-2 pl-4"
                      style={{
                        backgroundColor: theme.colors.bgSurface,
                        borderColor: theme.colors.borderSubtle,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          haptics.selection();
                          openService({
                            id: item.catalogId,
                            locale: item.locale,
                            type: item.kind,
                            categoryId: item.categoryId,
                            title: item.title,
                            agency: item.agencyName,
                            description: item.summary,
                            sourceDomain: item.sourceDomain,
                            sourceUrl: item.sourceUrl,
                            verifiedDate: isIsoDateString(item.lastVerified)
                              ? item.lastVerified
                              : undefined,
                          });
                        }}
                        aria-label={`${item.title}, ${item.agencyName}`}
                        className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 text-left transition-opacity hover:opacity-85"
                      >
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: theme.colors.brand100 }}
                        >
                          <Icon name={iconName} size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className="line-clamp-2 text-base font-semibold"
                            style={{ color: theme.colors.textPrimary }}
                          >
                            {item.title}
                          </p>
                          {subtitle ? (
                            <p className="truncate text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                              {subtitle}
                            </p>
                          ) : null}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          haptics.selection();
                          savedResult.remove.mutate(item.catalogId);
                        }}
                        disabled={savedResult.remove.isPending}
                        aria-label={`${strings.data.remove} ${item.title}`}
                        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-75 disabled:opacity-45"
                      >
                        <Icon
                          name="Bookmark"
                          size={theme.sizes.iconMd}
                          color={theme.colors.actionPrimary}
                          strokeWidth={2.2}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : savedResult.isSuccess ? (
              <DataState message={strings.data.savedEmpty} />
            ) : null}

            <PageFooter
              more={!!savedResult.hasNextPage}
              loading={savedResult.isFetchingNextPage}
              error={savedResult.isFetchNextPageError ? savedResult.error : undefined}
              onMore={() => savedResult.fetchNextPage({ cancelRefetch: false })}
            />
          </div>
        )}
      </div>

      {/* Sort Bottom Sheet */}
      <BottomSheet
        visible={sheetOpen}
        title={strings.search.filterLabel}
        onClose={() => setSheetOpen(false)}
      >
        <div className="flex flex-col gap-2">
          <p
            className="text-xs font-medium tracking-wider"
            style={{ color: theme.colors.textMuted }}
          >
            {strings.search.sortByTitle.toUpperCase()}
          </p>
          {(['asc', 'desc'] as const).map((dir, i) => (
            <React.Fragment key={dir}>
              {i > 0 ? (
                <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
              ) : null}
              <button
                type="button"
                role="radio"
                aria-checked={draftSort === dir}
                onClick={() => {
                  haptics.selection();
                  setDraftSort(dir);
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between py-2 text-left"
              >
                <span className="text-[15px]" style={{ color: theme.colors.textPrimary }}>
                  {dir === 'asc' ? strings.ui.sortTitleAsc : strings.ui.sortTitleDesc}
                </span>
                <span
                  className="flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.5px]"
                  style={{
                    borderColor:
                      draftSort === dir ? theme.colors.actionPrimary : theme.colors.borderStrong,
                  }}
                >
                  {draftSort === dir ? (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: theme.colors.actionPrimary }}
                    />
                  ) : null}
                </span>
              </button>
            </React.Fragment>
          ))}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={resetFilterSheet}
            className="min-h-[48px] flex-1 cursor-pointer rounded-full text-[15px] font-semibold transition-opacity hover:opacity-85"
            style={{
              backgroundColor: theme.colors.brand100,
              color: theme.colors.actionPrimary,
            }}
          >
            {strings.common.reset}
          </button>
          <button
            type="button"
            onClick={applyFilterSheet}
            className="min-h-[48px] flex-[1.6] cursor-pointer rounded-full text-[15px] font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: theme.colors.actionPrimary,
              color: theme.colors.textOnPrimary,
            }}
          >
            {strings.common.apply}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
