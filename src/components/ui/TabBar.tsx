import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export type TabKey = 'home' | 'search' | 'categories' | 'news' | 'contacts' | 'saved' | 'more';

export interface TabBarProps {
  activeTab: TabKey;
  onSelectTab?: (tab: TabKey) => void;
}

interface TabItemConfig {
  key: Exclude<TabKey, 'search' | 'saved'>;
  icon: IconName;
  route: '/' | '/categories' | '/news' | '/contacts' | '/more';
}

const ALL_TAB_ITEMS: TabItemConfig[] = [
  { key: 'home', icon: 'Home', route: '/' },
  { key: 'categories', icon: 'BookOpen', route: '/categories' },
  { key: 'news', icon: 'Newspaper', route: '/news' },
  { key: 'contacts', icon: 'Building2', route: '/contacts' },
  { key: 'more', icon: 'User', route: '/more' },
];

export const TabBar = React.memo(function TabBar({ activeTab, onSelectTab }: TabBarProps) {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();

  const getTabLabel = useCallback(
    (key: TabItemConfig['key']): string => {
      switch (key) {
        case 'home':
          return strings.tabs.home;
        case 'categories':
          return strings.search.filters.guide;
        case 'news':
          return strings.tabs.news;
        case 'contacts':
          return strings.tabs.contacts;
        case 'more':
          return strings.more.headerTitle;
      }
    },
    [strings],
  );

  const handlePress = useCallback(
    (item: TabItemConfig) => {
      haptics.selection();
      if (onSelectTab) {
        onSelectTab(item.key);
        return;
      }
      navigate(item.route);
    },
    [onSelectTab, navigate],
  );

  return (
    <nav
      role="tablist"
      aria-label="Primary navigation"
      className="fixed right-0 bottom-0 left-0 z-30 w-full border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      style={{
        backgroundColor: theme.colors.bgSurface,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-around px-2 pt-2 pb-1.5">
        {ALL_TAB_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          const label = getTabLabel(item.key);

          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-label={label}
              aria-selected={isActive}
              onClick={() => handlePress(item)}
              className="flex min-h-[48px] min-w-[44px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl transition-opacity hover:opacity-80"
            >
              <Icon
                name={item.icon}
                size={theme.sizes.iconLg}
                color={isActive ? theme.colors.actionPrimary : theme.colors.tabInactive}
                strokeWidth={isActive ? 2.1 : 1.6}
              />
              <span
                className="truncate text-[11px] leading-4"
                style={{
                  color: isActive ? theme.colors.actionPrimary : theme.colors.tabInactive,
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
