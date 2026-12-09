import React, { useCallback, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CircleCheck, ClipboardList, Search } from 'lucide-react-native';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { welcomeTokens as tokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';

function StepIcon({ stepNumber }: { stepNumber: number }) {
  if (stepNumber === 1) return <Search size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
  if (stepNumber === 2) return <ClipboardList size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
  return <CircleCheck size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
}

/**
 * Step 2 of Onboarding: Shared top logo slot, concise title & subtitle, and three floating
 * white step cards (Search, Understand, Proceed) over the architectural backdrop.
 */
export default function IntroStepOneScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const { logoSize, contentInsets } = useOnboardingLayout();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);

  const handleSkip = useCallback(() => {
    if (user) {
      completeOnboarding();
      router.replace('/(tabs)');
      return;
    }
    router.replace('/(onboarding)/welcome');
  }, [completeOnboarding, router, user]);

  const handleNext = useCallback(() => {
    router.push('/(onboarding)/welcome');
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
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.25} style={styles.title}>
            {strings.onboarding.page1Title}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.subtitle}>
            {strings.onboarding.page1Subtitle}
          </Text>

          <View style={styles.cardsStack}>
            {strings.onboarding.page1Steps.map((step) => (
              <View key={step.stepNumber} style={styles.stepCard}>
                <View
                  style={styles.iconBox}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <StepIcon stepNumber={step.stepNumber} />
                </View>
                <View style={styles.stepCopy}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.bottomDock}>
          <PaginationDots count={3} activeIndex={1} inverse />
          <View style={styles.ctaWrap}>
            <WelcomeAction label={strings.common.continue} onPress={handleNext} />
          </View>
          <WelcomeAction label={strings.onboarding.skipForNow} onPress={handleSkip} secondary />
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
      gap: theme.spacing.lg,
    },
    topSection: {
      width: '100%',
      maxWidth: tokens.maxContentWidth,
      alignItems: 'center',
    },
    title: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 24,
      lineHeight: 32,
      letterSpacing: -0.5,
      color: tokens.white,
      textAlign: 'center',
      marginTop: theme.spacing.lg,
    },
    subtitle: {
      fontFamily: theme.fontFamilies.bodyRegular,
      fontSize: 14,
      lineHeight: 20,
      color: tokens.secondaryText,
      textAlign: 'center',
      paddingHorizontal: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    cardsStack: {
      width: '100%',
      gap: theme.spacing.md,
      marginTop: theme.spacing.xl,
    },
    stepCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      borderRadius: 20,
      backgroundColor: tokens.surfaceCard,
      borderWidth: theme.border.hairline,
      borderColor: tokens.logoBorder,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md + 2,
      shadowColor: tokens.logoShadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 6,
    },
    iconBox: {
      width: 52,
      height: 52,
      borderRadius: 14,
      backgroundColor: tokens.surfaceTagBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepCopy: {
      flex: 1,
      gap: 3,
    },
    stepTitle: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      fontSize: 16.5,
      lineHeight: 22,
      color: tokens.darkNavy,
    },
    stepDescription: {
      fontFamily: theme.fontFamilies.bodyRegular,
      fontSize: 13.5,
      lineHeight: 19,
      color: tokens.surfaceTextMuted,
    },
    bottomDock: {
      width: '100%',
      maxWidth: tokens.maxButtonWidth,
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    ctaWrap: {
      width: '100%',
      marginTop: theme.spacing.xs,
    },
  });
  return styles;
}
