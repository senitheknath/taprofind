import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { useEmergencyNumbers } from '@/hooks/useEmergencyNumbers';
import { useSavedCount } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber } from '@/utils/callNumber';
import { getUserInitials } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

const SCALE_STEPS = [0, 1, 2, 3, 4] as const;

/**
 * Taprofind Account / Profile Screen:
 * - Large bold Account header
 * - User summary white card (blue initials avatar, display name, email, accurate saved count)
 * - LANGUAGE section with pill SegmentedControl
 * - PREFERENCES grouped card (Dark mode switch + Text size A- ••••• A+ stepper), fully localized
 * - PUBLIC RESOURCES grouped card (Feedback, Gazettes & Acts) + Emergency Helplines
 * - Full-width pill Sign out / Sign in button & version footer
 */
export default function MoreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const strings = useStrings();
  const { user, logout } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);
  const textScaleIndex = usePreferencesStore((s) => s.textScaleIndex);
  const setTextScaleIndex = usePreferencesStore((s) => s.setTextScaleIndex);

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<unknown>(null);

  const savedCount = useSavedCount();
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

  const handleFeedback = useCallback(() => router.push('/feedback'), [router]);

  const handleEmergency = useCallback(
    (item: { number: string }) => {
      void callNumber(item.number).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );

  const handleSignOut = useCallback(() => {
    if (!user) {
      router.push('/(onboarding)/welcome');
      return;
    }
    haptics.medium();
    setSignOutError(null);
    setSigningOut(true);
    void logout()
      .catch(setSignOutError)
      .finally(() => setSigningOut(false));
  }, [user, router, logout]);

  const initials = getUserInitials(user?.displayName, user?.email, strings.auth.guestLabel);
  const scaleLabels = strings.more.textSizeLabels;
  const scaleLabel = scaleLabels.at(textScaleIndex) ?? scaleLabels[0] ?? '';

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Large Bold Account Title */}
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {strings.more.headerTitle}
          </Text>

          {/* Citizen Identity Card */}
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
              <Text maxFontSizeMultiplier={1.2} style={styles.avatarInitials}>
                {initials}
              </Text>
            </View>
            <View style={styles.profileText}>
              <Text numberOfLines={1} style={styles.profileName}>
                {user ? (user.displayName ?? strings.account.title) : strings.auth.guestLabel}
              </Text>
              <Text numberOfLines={1} style={styles.profileMeta}>
                {user?.email ?? strings.auth.googleButton}
              </Text>
              {user && savedCount.ready ? (
                <Text numberOfLines={1} style={styles.profileStats}>
                  {formatString(strings.more.savedCount, { count: savedCount.count })}
                </Text>
              ) : null}
            </View>
          </Pressable>

          {/* LANGUAGE Section */}
          <View style={styles.section}>
            <Text style={styles.eyebrow}>{strings.account.language.toUpperCase()}</Text>
            <SegmentedControl
              options={segmentOptions}
              selectedValue={selectedLanguage}
              onSelect={setSelectedLanguage}
            />
          </View>

          {/* PREFERENCES Section */}
          <View style={styles.section}>
            <Text style={styles.eyebrow}>{strings.more.preferencesTitle.toUpperCase()}</Text>
            <View style={styles.groupedCard}>
              {/* Dark Mode Toggle Row */}
              <View style={styles.prefRow}>
                <View style={styles.softIconCircle}>
                  <Icon
                    name={themeMode === 'dark' ? 'Moon' : 'Sun'}
                    size={theme.sizes.iconSm}
                    color={theme.colors.actionPrimary}
                  />
                </View>
                <Text style={styles.rowTitle}>{strings.more.darkMode}</Text>
                <Switch
                  value={themeMode === 'dark'}
                  onValueChange={(enabled) => {
                    haptics.selection();
                    setThemeMode(enabled ? 'dark' : 'light');
                  }}
                  trackColor={{
                    false: theme.colors.bgField,
                    true: theme.colors.actionPrimary,
                  }}
                  thumbColor={theme.colors.white}
                  accessibilityLabel={strings.more.darkMode}
                />
              </View>

              <View style={styles.divider} />

              {/* Text Size Stepper Row */}
              <View style={styles.textSizeBlock}>
                <View style={styles.textSizeHeader}>
                  <View style={styles.softIconCircle}>
                    <Text maxFontSizeMultiplier={1.1} style={styles.aaGlyph}>
                      Aa
                    </Text>
                  </View>
                  <Text style={styles.rowTitle}>{strings.more.textSize}</Text>
                  <Text style={styles.scaleValueLabel}>{scaleLabel}</Text>
                </View>

                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => {
                      haptics.selection();
                      setTextScaleIndex(textScaleIndex - 1);
                    }}
                    disabled={textScaleIndex <= 0}
                    accessibilityRole="button"
                    accessibilityLabel={strings.more.decreaseTextSizeA11y}
                    style={({ pressed }) => [
                      styles.stepCircleBtn,
                      textScaleIndex <= 0 && styles.stepDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text maxFontSizeMultiplier={1.15} style={styles.stepBtnText}>
                      A-
                    </Text>
                  </Pressable>

                  <View style={styles.dotsRow}>
                    {SCALE_STEPS.map((step) => {
                      const active = step <= textScaleIndex;
                      const stepLabel = scaleLabels.at(step) ?? scaleLabels[0] ?? '';
                      return (
                        <Pressable
                          key={step}
                          onPress={() => {
                            haptics.selection();
                            setTextScaleIndex(step);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={formatString(strings.more.textSizeOptionA11y, {
                            label: stepLabel,
                          })}
                          style={styles.dotHitTarget}
                        >
                          <View style={[styles.stepDot, active && styles.stepDotActive]} />
                        </Pressable>
                      );
                    })}
                  </View>

                  <Pressable
                    onPress={() => {
                      haptics.selection();
                      setTextScaleIndex(textScaleIndex + 1);
                    }}
                    disabled={textScaleIndex >= 4}
                    accessibilityRole="button"
                    accessibilityLabel={strings.more.increaseTextSizeA11y}
                    style={({ pressed }) => [
                      styles.stepCircleBtn,
                      textScaleIndex >= 4 && styles.stepDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text maxFontSizeMultiplier={1.15} style={styles.stepBtnText}>
                      A+
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>

          {/* PUBLIC RESOURCES Section */}
          <View style={styles.section}>
            <Text style={styles.eyebrow}>{strings.more.libraryTitle.toUpperCase()}</Text>
            <View style={styles.groupedCard}>
              <Pressable
                onPress={() => {
                  haptics.selection();
                  handleFeedback();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.more.feedbackTitle}
                style={({ pressed }) => [styles.supportRow, pressed && styles.pressed]}
              >
                <View style={styles.softIconCircle}>
                  <Icon
                    name="HelpCircle"
                    size={theme.sizes.iconSm}
                    color={theme.colors.actionPrimary}
                  />
                </View>
                <Text style={styles.rowTitle}>{strings.more.feedbackTitle}</Text>
                <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                onPress={() => {
                  haptics.selection();
                  handleGazettes();
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.more.gazettesTitle}
                style={({ pressed }) => [styles.supportRow, pressed && styles.pressed]}
              >
                <View style={styles.softIconCircle}>
                  <Icon name="Shield" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                </View>
                <Text style={styles.rowTitle}>{strings.more.gazettesTitle}</Text>
                <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* Emergency Helplines */}
          {emergencyNumbers.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.eyebrow}>{strings.more.emergencyTitle.toUpperCase()}</Text>
              <View style={styles.groupedCard}>
                {emergencyNumbers.map((item, idx) => (
                  <View key={item.id}>
                    <Pressable
                      onPress={() => {
                        haptics.medium();
                        handleEmergency(item);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.number} ${item.label}`}
                      style={({ pressed }) => [styles.supportRow, pressed && styles.pressed]}
                    >
                      <View
                        style={[
                          styles.softIconCircle,
                          item.variant === 'police' && styles.dangerIconCircle,
                        ]}
                      >
                        <Icon
                          name={item.iconName}
                          size={theme.sizes.iconSm}
                          color={
                            item.variant === 'police'
                              ? theme.colors.semanticDanger
                              : theme.colors.actionPrimary
                          }
                        />
                      </View>
                      <Text style={styles.rowTitle}>{item.label}</Text>
                      <Text style={styles.emergencyNum}>{item.number}</Text>
                    </Pressable>
                    {idx < emergencyNumbers.length - 1 ? <View style={styles.divider} /> : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <DataState error={signOutError} />

          {/* Full-width White Pill Sign Out / Sign In Button */}
          <Pressable
            onPress={handleSignOut}
            disabled={signingOut}
            accessibilityRole="button"
            accessibilityLabel={user ? strings.auth.signOut : strings.auth.googleButton}
            style={({ pressed }) => [styles.signOutPill, pressed && styles.pressed]}
          >
            <Icon
              name={user ? 'LogOut' : 'User'}
              size={theme.sizes.iconSm}
              color={theme.colors.textPrimary}
            />
            <Text style={styles.signOutText}>
              {user ? strings.auth.signOut : strings.auth.googleButton}
            </Text>
          </Pressable>

          {/* Footer Version */}
          <Text style={styles.footerVersion}>
            {`${strings.app.name} ${Constants.expoConfig?.version ?? ''} · ${strings.more.headerSubtitle}`}
          </Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    safeArea: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.lg,
    },
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
    },
    avatarCircle: {
      width: theme.sizes.avatarLg + theme.spacing.xs,
      height: theme.sizes.avatarLg + theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    profileText: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    profileName: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    profileMeta: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    profileStats: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    section: {
      gap: theme.spacing.sm,
    },
    eyebrow: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      letterSpacing: 0.7,
      paddingHorizontal: theme.spacing.xs,
    },
    groupedCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
    },
    prefRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.md,
    },
    supportRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.md,
    },
    softIconCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerIconCircle: {
      backgroundColor: theme.colors.semanticDangerBg,
    },
    aaGlyph: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
    },
    rowTitle: {
      ...theme.typography.bodyMedium,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    scaleValueLabel: {
      ...theme.typography.agency,
      color: theme.colors.textMuted,
    },
    emergencyNum: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
      fontVariant: ['tabular-nums'],
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
    },
    textSizeBlock: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
    },
    textSizeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    stepCircleBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepDisabled: {
      opacity: 0.4,
    },
    stepBtnText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    dotsRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-evenly',
    },
    dotHitTarget: {
      minWidth: theme.spacing.tapMin - theme.spacing.sm,
      minHeight: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepDot: {
      width: theme.sizes.dotMd,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.borderStrong,
    },
    stepDotActive: {
      backgroundColor: theme.colors.actionPrimary,
    },
    signOutPill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      minHeight: theme.spacing.tapMin + theme.spacing.sm,
      paddingHorizontal: theme.spacing.xl,
    },
    signOutText: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    footerVersion: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      textAlign: 'center',
      paddingTop: theme.spacing.xs,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
