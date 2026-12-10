import React, { useCallback, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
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
  route: '/(tabs)' | '/(tabs)/categories' | '/(tabs)/news' | '/(tabs)/contacts' | '/(tabs)/more';
}

/**
 * Mobile: 5-tab bottom bar (Home · Guides · News · Contacts · Account).
 * Web: 4-tab bottom bar (Home · Guides · Contacts · Account) — News is mobile-only.
 */
const ALL_TAB_ITEMS: TabItemConfig[] = [
  { key: 'home', icon: 'Home', route: '/(tabs)' },
  { key: 'categories', icon: 'BookOpen', route: '/(tabs)/categories' },
  { key: 'news', icon: 'Newspaper', route: '/(tabs)/news' },
  { key: 'contacts', icon: 'Building2', route: '/(tabs)/contacts' },
  { key: 'more', icon: 'User', route: '/(tabs)/more' },
];

export const TabBar = React.memo(function TabBar({ activeTab, onSelectTab }: TabBarProps) {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const tabItems = useMemo(
    () => (Platform.OS === 'web' ? ALL_TAB_ITEMS.filter((item) => item.key !== 'news') : ALL_TAB_ITEMS),
    [],
  );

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
      router.replace(item.route);
    },
    [onSelectTab, router],
  );

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <View style={styles.bar} accessibilityRole="tablist">
        {tabItems.map((item) => {
          const isActive = item.key === activeTab;
          const label = getTabLabel(item.key);

          return (
            <Pressable
              key={item.key}
              onPress={() => handlePress(item)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}
            >
              <Icon
                name={item.icon}
                size={theme.sizes.iconLg}
                color={isActive ? theme.colors.actionPrimary : theme.colors.tabInactive}
                strokeWidth={isActive ? 2.1 : 1.6}
              />
              <Text
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                style={[styles.label, isActive ? styles.activeLabel : styles.inactiveLabel]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    safeArea: {
      backgroundColor: theme.colors.bgSurface,
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingHorizontal: theme.spacing.sm,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
    },
    tabButton: {
      flex: 1,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      minWidth: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    label: {
      ...theme.typography.tabLabel,
    },
    activeLabel: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
    },
    inactiveLabel: {
      color: theme.colors.tabInactive,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
