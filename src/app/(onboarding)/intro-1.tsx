import React, { useCallback, useMemo } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { StepList } from '@/components/ui/StepList';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';

/**
 * Step 2 of Onboarding: Uber-inspired Taprofind blue brand hero panel paired
 * with clean Apple-grouped walkthrough steps and bottom thumb-zone actions.
 */
export default function IntroStepOneScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);

  const handleSkip = useCallback(() => {
    completeOnboarding();
    router.replace(user ? '/(tabs)' : '/login');
  }, [completeOnboarding, router, user]);

  const handleNext = useCallback(() => {
    router.push('/(onboarding)/intro-2');
  }, [router]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <BrandLogo variant="inverseWordmark" width={148} />
          <Text accessibilityRole="header" style={styles.heroTitle}>
            {strings.onboarding.page1Title}
          </Text>
          <Text style={styles.heroSubtitle}>{strings.onboarding.page1Subtitle}</Text>
        </View>

        <View style={styles.stepsCard}>
          <StepList steps={strings.onboarding.page1Steps} />
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <PaginationDots count={3} activeIndex={1} />
        <Button
          label={strings.common.next}
          pill
          iconName="ChevronRight"
          onPress={handleNext}
        />
        <Button
          label={strings.common.skip}
          variant="link"
          onPress={handleSkip}
        />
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
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
      gap: theme.spacing.lg,
    },
    heroCard: {
      backgroundColor: theme.colors.actionPrimary,
      borderRadius: theme.radius['2xl'],
      padding: theme.spacing['2xl'],
      gap: theme.spacing.md,
    },
    heroTitle: {
      ...theme.typography.largeTitle,
      color: theme.colors.textOnPrimary,
      marginTop: theme.spacing.sm,
    },
    heroSubtitle: {
      ...theme.typography.body,
      color: theme.colors.textOnPrimary,
    },
    stepsCard: {
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
      padding: theme.spacing.lg,
    },
    bottomDock: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.lg,
      gap: theme.spacing.sm,
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
    },
  });
  return styles;
}
