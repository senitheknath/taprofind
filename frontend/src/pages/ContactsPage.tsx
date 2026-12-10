import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import { useDepartments } from '@/hooks/useDepartments';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

export default function ContactsPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();

  const directory = useDepartments();
  const [query, setQuery] = useState('');

  const normalizedQuery = query.normalize('NFC').trim().toLowerCase();

  const filteredDepartments = useMemo(() => {
    if (!normalizedQuery) return directory.departments;
    return directory.departments.filter((dept) => {
      const contactBits = dept.contacts.map(
        (c) => `${c.label} ${c.value} ${c.address} ${c.hours}`,
      );
      const haystack = [
        dept.name,
        dept.hotline,
        dept.website,
        dept.email,
        dept.address,
        dept.hours,
        ...contactBits,
      ]
        .filter(Boolean)
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [directory.departments, normalizedQuery]);

  const handleRefresh = useCallback(() => {
    void directory.refresh().catch(() => undefined);
  }, [directory]);

  return (
    <div className="flex flex-1 flex-col pb-32" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4">
        <h1
          className="font-semibold"
          style={{ ...theme.typography.largeTitle, color: theme.colors.textPrimary }}
        >
          {strings.contacts.headerTitle}
        </h1>

        <div
          className="flex min-h-[52px] items-center gap-1 rounded-[18px] border px-2.5"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          <span className="inline-flex h-11 w-9 shrink-0 items-center justify-center">
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={strings.contacts.searchPlaceholder}
            maxLength={MAX_QUERY_LENGTH}
            aria-label={strings.contacts.searchPlaceholder}
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-[14px] outline-none sm:text-[15px]"
            style={{ color: theme.colors.textPrimary }}
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                haptics.selection();
                setQuery('');
              }}
              aria-label={strings.contacts.clearSearchA11y}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
            >
              <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            </button>
          ) : null}
        </div>

        <DataState error={directory.error} offline={directory.offline} onRetry={handleRefresh} />

        <section className="flex flex-col gap-3">
          <p
            className="px-1 text-xs font-medium tracking-wider"
            style={{ color: theme.colors.textMuted }}
          >
            {strings.contacts.governmentServicesTitle.toUpperCase()}
          </p>

          {directory.isPending ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 rounded-3xl border px-4 py-3.5"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <Skeleton width={44} height={44} rounded="pill" className="shrink-0" />
                  <Skeleton width="65%" height={16} />
                </div>
              ))}
            </div>
          ) : filteredDepartments.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredDepartments.map((dept) => (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => {
                    haptics.selection();
                    navigate(`/department/${encodeURIComponent(dept.id)}`);
                  }}
                  aria-label={dept.name}
                  className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-3xl border px-4 py-3.5 text-left transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: theme.colors.brand100 }}
                  >
                    <Icon name="Building2" size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
                  </div>
                  <span
                    className="line-clamp-2 flex-1 text-base font-semibold leading-6"
                    style={{ color: theme.colors.textPrimary }}
                  >
                    {dept.name}
                  </span>
                  <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
                </button>
              ))}
            </div>
          ) : !directory.error ? (
            normalizedQuery ? (
              <div
                className="rounded-3xl border px-4 py-6 text-center"
                style={{
                  backgroundColor: theme.colors.bgSurface,
                  borderColor: theme.colors.borderSubtle,
                }}
              >
                <p className="text-[15px]" style={{ color: theme.colors.textMuted }}>
                  {strings.contacts.noResults}
                </p>
              </div>
            ) : (
              <DataState empty />
            )
          ) : null}
        </section>
      </main>
    </div>
  );
}
