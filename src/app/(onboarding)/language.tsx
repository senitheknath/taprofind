import React, { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Icon } from '@/components/ui/Icon';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { usePreferencesStore } from '@/store/preferences';
import { fontFamilies, welcomeTokens as tokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

interface LanguageOptionItem {
  code: LanguageCode;
  title: string;
  subtitle: string;
  a11yLabel: string;
}

/**
 * Step 1 of Onboarding: Language selection styled with the TaproFind welcome theme
 * and full-screen Sri Lankan architectural backdrop, using three individual floating
 * language cards and the shared fixed top logo slot.
 */
export default function LanguageSelectScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { logoSize, contentInsets } = useOnboardingLayout();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);

  const options: LanguageOptionItem[] = useMemo(
    () => [
      { code: 'en', title: 'English', subtitle: 'English', a11yLabel: strings.languageSelect.options.en },
      { code: 'si', title: 'සිංහල', subtitle: 'Sinhala', a11yLabel: strings.languageSelect.options.si },
      { code: 'ta', title: 'தமிழ்', subtitle: 'Tamil', a11yLabel: strings.languageSelect.options.ta },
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
    <View style={styles.screen}>
      <StatusBar style="light" />
      <WelcomeBackdrop />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, contentInsets]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topSection}>
          <WelcomeLogo size={logoSize} accessibilityLabel={strings.welcome.logoA11y} />
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.appTitle}>
            {strings.welcome.brandName}
          </Text>

          <View style={styles.selectorSection}>
            <View style={styles.promptWrap}>
              <Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={styles.promptTitle}>
                {strings.languageSelect.labelLine1} {strings.languageSelect.labelLine2}
              </Text>
            </View>
            <View style={styles.cardsStack}>
              {options.map((opt) => {
                const selected = selectedLanguage === opt.code;
                return (
                  <Pressable
                    key={opt.code}
                    onPress={() => handleSelectOption(opt.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected, checked: selected }}
                    accessibilityLabel={opt.a11yLabel}
                    style={({ pressed }) => [
                      styles.optionCard,
                      selected && styles.optionCardSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.optionCopy}>
                      <Text
                        numberOfLines={1}
                        style={[styles.optionTitle, selected && styles.optionTitleSelected]}
                      >
                        {opt.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.optionSubtitle}>
                        {opt.subtitle}
                      </Text>
                    </View>
                    <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                      {selected ? (
                        <Icon name="Check" size={theme.sizes.iconXs} color={tokens.white} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.bottomDock}>
          <PaginationDots count={3} activeIndex={0} inverse />
          <View style={styles.ctaWrap}>
            <WelcomeAction label={strings.common.continue} onPress={handleContinue} />
          </View>
          <View style={styles.footerSlot}>
            <Text numberOfLines={2} style={styles.footerText}>
              {strings.languageSelect.footer}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: tokens.primaryBlue,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: theme.spacing.xl,
    },
    topSection: {
      width: '100%',
      maxWidth: tokens.maxContentWidth,
      alignItems: 'center',
    },
    appTitle: {
      fontFamily: fontFamilies.headingSemiBold,
      fontSize: 34,
      lineHeight: 42,
      letterSpacing: -0.8,
      color: tokens.white,
      textAlign: 'center',
      marginTop: theme.spacing.lg,
    },
    selectorSection: {
      width: '100%',
      gap: theme.spacing.sm,
      marginTop: theme.spacing['2xl'],
    },
    promptWrap: {
      height: 28,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xs,
    },
    promptTitle: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 15.5,
      lineHeight: 26,
      color: tokens.secondaryText,
    },
    cardsStack: {
      width: '100%',
      gap: theme.spacing.md,
    },
    optionCard: {
      height: 70,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
      gap: theme.spacing.md,
      borderRadius: 18,
      backgroundColor: tokens.surfaceCard,
      borderWidth: 2,
      borderColor: tokens.transparent,
      shadowColor: tokens.logoShadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
      elevation: 5,
    },
    optionCardSelected: {
      backgroundColor: tokens.white,
      borderColor: tokens.selectedRing,
    },
    optionCopy: {
      flex: 1,
      justifyContent: 'center',
      gap: 2,
    },
    optionTitle: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 17,
      lineHeight: 24,
      color: tokens.darkNavy,
    },
    optionTitleSelected: {
      color: tokens.darkNavy,
    },
    optionSubtitle: {
      fontFamily: theme.fontFamilies.bodyRegular,
      fontSize: 13,
      lineHeight: 18,
      color: tokens.surfaceTextMuted,
    },
    radioCircle: {
      width: theme.sizes.iconXl,
      height: theme.sizes.iconXl,
      borderRadius: theme.radius.pill,
      borderWidth: 1.5,
      borderColor: tokens.surfaceBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleSelected: {
      backgroundColor: tokens.primaryBlue,
      borderColor: tokens.primaryBlue,
    },
    bottomDock: {
      width: '100%',
      maxWidth: tokens.maxButtonWidth,
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    ctaWrap: {
      width: '100%',
    },
    footerSlot: {
      height: 44,
      width: '100%',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
    },
    footerText: {
      fontFamily: theme.fontFamilies.bodyRegular,
      fontSize: 12,
      lineHeight: 20,
      color: tokens.secondaryText,
      textAlign: 'center',
    },
    pressed: {
      backgroundColor: tokens.pressHighlight,
    },
  });
  return styles;
}
