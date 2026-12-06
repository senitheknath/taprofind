import React, { useCallback, useMemo } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader } from '@/components/ui/AppHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { useSidebar } from '@/components/ui/SidebarNav';
import { LANGUAGE_CODES } from '@/content/languages';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface WelcomeHeaderProps {
  query?: string;
  onChangeQuery?: (text: string) => void;
  onSubmitSearch?: () => void;
}

function getLanguageBadgeLabel(
  code: LanguageCode,
  map: { readonly en: string; readonly si: string; readonly ta: string },
): string {
  switch (code) {
    case 'si':
      return map.si;
    case 'ta':
      return map.ta;
    case 'en':
    default:
      return map.en;
  }
}

export const WelcomeHeader = React.memo(function WelcomeHeader({
  query,
  onChangeQuery,
  onSubmitSearch,
}: WelcomeHeaderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const sidebar = useSidebar();
  const theme = useTheme();
  const strings = useStrings();
  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);
  const styles = useMemo(() => createStyles(theme), [theme]);

  const langBadge = getLanguageBadgeLabel(selectedLanguage, strings.header.languageBadge);
  const initial = user
    ? (user.displayName ?? user.email ?? 'U').slice(0, 1).toLocaleUpperCase()
    : strings.auth.guestLabel.slice(0, 1).toLocaleUpperCase();

  const handleAvatar = useCallback(() => {
    haptics.selection();
    router.push('/account');
  }, [router]);

  const handleCycleLanguage = useCallback(() => {
    haptics.selection();
    const next = LANGUAGE_CODES.at(
      (LANGUAGE_CODES.indexOf(selectedLanguage) + 1) % LANGUAGE_CODES.length,
    );
    if (next) setSelectedLanguage(next);
  }, [selectedLanguage, setSelectedLanguage]);

  return (
    <AppHeader
      hairline
      onMenuPress={sidebar?.openSidebar}
      rightSlot={
        <View style={styles.rightGroup}>
          <View style={styles.brandRow}>
            <BrandLogo variant="wordmark" width={104} />

          </View>

          <View style={styles.actionsGroup}>
            <Pressable
              onPress={handleAvatar}
              accessibilityRole="button"
              accessibilityLabel={strings.header.avatarA11y}
              style={({ pressed }) => [styles.avatarTouch, pressed && styles.pressed]}
            >
              <View style={styles.avatarCircle}>
                <Text maxFontSizeMultiplier={1.2} style={styles.avatarInitial}>
                  {initial}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      }
    >
      <SearchBar
        value={query}
        onChangeText={onChangeQuery}
        onSubmit={onSubmitSearch}
        rightChipLabel={langBadge}
        onPressRightChip={handleCycleLanguage}
        rightChipAccessibilityLabel={`${strings.header.languagePillA11y}: ${langBadge}`}
      />
    </AppHeader>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    rightGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    actionsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    iconActionBtn: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarTouch: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
