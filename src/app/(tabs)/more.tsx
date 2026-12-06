import React, { useCallback, useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { EmergencyRow } from '@/components/features/EmergencyRow';
import { AppHeader } from '@/components/ui/AppHeader';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { useSidebar } from '@/components/ui/SidebarNav';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';

/**
 * Apple iOS Settings + Uber Account tab:
 * Clean large-title header, profile summary card, instant language switcher,
 * inset-grouped Public Resources list, Emergency Helplines strip, and feedback row.
 */
export default function MoreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const strings = useStrings();
  const sidebar = useSidebar();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);
  const emergency = useEmergencyNumbers();
  const emergencyNumbers = emergency.data ?? [];

  const segmentOptions: SegmentOption<LanguageCode>[] = useMemo(
    () => [
      { value: 'en', label: strings.more.segments.en },
      { value: 'si', label: strings.more.segments.si },
      { value: 'ta', label: strings.more.segments.ta },
    ],
    [strings],
  );

  const handleGazettes = useCallback(
    () => router.push({ pathname: '/search-results', params: { browse: '1', type: 'gazette' } }),
    [router],
  );
  const handleBrowseGuides = useCallback(
    () => router.push({ pathname: '/search-results', params: { browse: '1', type: 'guide' } }),
    [router],
  );
  const handleEmergency = useCallback(
    (item: { number: string }) => {
      void callNumber(item.number).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );
  const handleFeedback = useCallback(() => router.push('/feedback'), [router]);

  const initial = user
    ? (user.displayName ?? user.email ?? 'U').slice(0, 1).toLocaleUpperCase()
    : strings.auth.guestLabel.slice(0, 1).toLocaleUpperCase();

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <AppHeader
        variant="large"
        hairline={false}
        title={strings.more.headerTitle}
        subtitle={strings.more.headerSubtitle}
        onMenuPress={sidebar?.openSidebar}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => {
            haptics.selection();
            router.push('/account');
          }}
          accessibilityRole="button"
          accessibilityLabel={strings.account.title}
          style={({ pressed }) => [styles.profileCard, pressed && styles.pressed]}
        >
          <View style={styles.avatarCircle}>
            <Text maxFontSizeMultiplier={1.2} style={styles.avatarInitial}>
              {initial}
            </Text>
          </View>
          <View style={styles.profileText}>
            <Text numberOfLines={1} style={styles.profileName}>
              {user ? (user.displayName ?? strings.account.title) : strings.auth.guestLabel}
            </Text>
            <Text numberOfLines={1} style={styles.profileSub}>
              {user?.email ?? strings.auth.googleButton}
            </Text>
          </View>
          <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
        </Pressable>

        <Card style={styles.languageCard}>
          <Text style={styles.cardLabel}>{strings.account.language}</Text>
          <SegmentedControl
            options={segmentOptions}
            selectedValue={selectedLanguage}
            onSelect={setSelectedLanguage}
          />
          <Text style={styles.languageCaption}>{strings.more.languageCaption}</Text>
        </Card>

        <View style={styles.section}>
          <SectionHeader title={strings.more.libraryTitle} />
          <Card noPadding>
            <ListRow
              iconName="Scale"
              title={strings.more.gazettesTitle}
              subtitle={strings.more.gazettesSubtitle}
              onPress={handleGazettes}
              showDivider
            />
            <ListRow iconName="FileText" title={strings.home.allGuides} onPress={handleBrowseGuides} />
          </Card>
        </View>

        <View style={styles.section}>
          <SectionHeader title={strings.more.emergencyTitle} />
          <DataState
            loading={emergency.isPending}
            error={emergency.error}
            onRetry={emergency.refresh}
            offline={emergency.resource?.offline}
            empty={emergency.isSuccess && !emergencyNumbers.length}
          />
          <EmergencyRow items={emergencyNumbers} onPressItem={handleEmergency} />
        </View>

        <View style={styles.section}>
          <SectionHeader title={strings.sidebar.accountGroup} />
          <Card noPadding>
            <ListRow
              iconName="Flag"
              title={strings.more.feedbackTitle}
              subtitle={strings.more.feedbackSubtitle}
              onPress={handleFeedback}
            />
          </Card>
        </View>

        <Text style={styles.footerVersion}>
          {strings.app.name + ' · ' + (Constants.expoConfig?.version ?? '')}
        </Text>
      </ScrollView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing['2xl'],
      gap: theme.spacing.lg,
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
      padding: theme.spacing.lg,
    },
    avatarCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      ...theme.typography.appTitle,
      color: theme.colors.textOnPrimary,
    },
    profileText: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    profileName: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
    },
    profileSub: {
      ...theme.typography.footer,
      color: theme.colors.textLink,
    },
    languageCard: {
      gap: theme.spacing.sm,
    },
    cardLabel: {
      ...theme.typography.sectionTitle,
      color: theme.colors.textPrimary,
    },
    languageCaption: {
      ...theme.typography.footer,
      color: theme.colors.textMuted,
    },
    section: {
      gap: theme.spacing.sm,
    },
    footerVersion: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
      paddingTop: theme.spacing.xs,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
