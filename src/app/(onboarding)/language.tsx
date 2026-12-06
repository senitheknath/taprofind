import React, { useCallback, useMemo } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

interface LanguageOptionItem {
  code: LanguageCode;
  label: string;
  shortTag: string;
}

/**
 * Step 1 of Onboarding: Clean Apple inset-grouped language selector paired
 * with the Taprofind brand mark and bottom-anchored Continue CTA.
 */
export default function LanguageSelectScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);

  const options: LanguageOptionItem[] = useMemo(
    () => [
      { code: 'en', label: strings.languageSelect.options.en, shortTag: 'EN' },
      { code: 'si', label: strings.languageSelect.options.si, shortTag: 'සිං' },
      { code: 'ta', label: strings.languageSelect.options.ta, shortTag: 'த' },
    ],
    [strings],
  );

  const handleSelectOption = useCallback(
    (code: LanguageCode) => {
      haptics.selection();
      setSelectedLanguage(code);
    },
    [setSelectedLanguage],
  );

  const handleContinue = useCallback(() => {
    router.push('/(onboarding)/intro-1');
  }, [router]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandHeader}>
          <View style={styles.logoFrame}>
            <BrandLogo variant="mark" width={theme.sizes.logoLg} decorative />
          </View>
          <Text accessibilityRole="header" style={styles.appTitle}>
            {strings.app.name}
          </Text>
          <Text style={styles.multilingualNames}>
            {strings.app.nameSinhala} · {strings.app.nameTamil}
          </Text>
        </View>

        <View style={styles.selectorSection}>
          <Text style={styles.promptTitle}>
            {strings.languageSelect.labelLine1} {strings.languageSelect.labelLine2}
          </Text>
          <View style={styles.groupedCard}>
            {options.map((opt, index) => {
              const selected = selectedLanguage === opt.code;
              const isLast = index === options.length - 1;
              return (
                <View key={opt.code}>
                  <Pressable
                    onPress={() => handleSelectOption(opt.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={opt.label}
                    style={({ pressed }) => [
                      styles.optionRow,
                      selected && styles.optionRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.tagPill, selected && styles.tagPillSelected]}>
                      <Text
                        maxFontSizeMultiplier={1.15}
                        style={[styles.tagText, selected && styles.tagTextSelected]}
                      >
                        {opt.shortTag}
                      </Text>
                    </View>
                    <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                      {opt.label}
                    </Text>
                    <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                      {selected ? (
                        <Icon name="Check" size={theme.sizes.iconXs} color={theme.colors.textOnPrimary} />
                      ) : null}
                    </View>
                  </Pressable>
                  {!isLast ? <View style={styles.divider} /> : null}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <PaginationDots count={3} activeIndex={0} />
        <Button
          label={strings.common.continue}
          pill
          iconName="ChevronRight"
          onPress={handleContinue}
        />
        <Text style={styles.footerText}>{strings.languageSelect.footer}</Text>
      </View>
    </SafeAreaView>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing['3xl'],
      paddingBottom: theme.spacing.xl,
      gap: theme.spacing['2xl'],
    },
    brandHeader: {
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    logoFrame: {
      width: theme.sizes.logoLg + theme.spacing.lg,
      height: theme.sizes.logoLg + theme.spacing.lg,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.sm,
    },
    appTitle: {
      ...theme.typography.largeTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    multilingualNames: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    selectorSection: {
      gap: theme.spacing.md,
    },
    promptTitle: {
      ...theme.typography.sectionTitle,
      color: theme.colors.textPrimary,
      paddingHorizontal: theme.spacing.xs,
    },
    groupedCard: {
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
      overflow: 'hidden',
    },
    optionRow: {
      minHeight: theme.spacing.tapMin + theme.spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
    },
    optionRowSelected: {
      backgroundColor: theme.colors.brandBlueTint6,
    },
    tagPill: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagPillSelected: {
      backgroundColor: theme.colors.actionPrimary,
    },
    tagText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textSecondary,
    },
    tagTextSelected: {
      color: theme.colors.textOnPrimary,
    },
    optionLabel: {
      flex: 1,
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.bodyMedium,
      color: theme.colors.textPrimary,
    },
    optionLabelSelected: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
    },
    radioCircle: {
      width: theme.sizes.iconXl,
      height: theme.sizes.iconXl,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleSelected: {
      backgroundColor: theme.colors.actionPrimary,
      borderColor: theme.colors.actionPrimary,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg + theme.sizes.avatarSm + theme.spacing.md,
    },
    bottomDock: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.lg,
      gap: theme.spacing.md,
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
    },
    footerText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
