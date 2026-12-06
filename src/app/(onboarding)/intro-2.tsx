import React, { useCallback, useMemo } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { ListRow } from '@/components/ui/ListRow';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';

/**
 * Step 3 of Onboarding: Calm Apple & Uber welcome summary highlighting
 * offline saving, trilingual support, and verified official portal sources.
 */
export default function IntroStepTwoScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);

  const handleFinish = useCallback(() => {
    completeOnboarding();
    router.replace(user ? '/(tabs)' : '/login');
  }, [completeOnboarding, router, user]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeTop}>
          <View style={styles.logoFrame}>
            <BrandLogo variant="mark" width={theme.sizes.logoSm + theme.spacing.sm} decorative />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {strings.onboarding.page2Title}
          </Text>
          <Text style={styles.subtitle}>{strings.onboarding.page2Subtitle}</Text>
        </View>

        <View style={styles.highlightsCard}>
          <ListRow
            iconName="Globe"
            title="EN / සිංහල / தமிழ்"
            subtitle={strings.more.languageCaption}
            onPress={handleFinish}
            showDivider
          />
          <ListRow
            iconName="Bookmark"
            title={strings.tabs.saved}
            subtitle={strings.saved.headerTitle}
            onPress={handleFinish}
            showDivider
          />
          <ListRow
            iconName="Shield"
            title={strings.guide.sources}
            subtitle={strings.ui.highConfidence}
            onPress={handleFinish}
          />
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <PaginationDots count={3} activeIndex={2} />
        <Button
          label={strings.common.getStarted}
          pill
          iconName="ArrowUpRight"
          onPress={handleFinish}
        />
        <Text style={styles.footerText}>{strings.onboarding.page2Footer}</Text>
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
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing['2xl'],
      gap: theme.spacing['2xl'],
    },
    welcomeTop: {
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    logoFrame: {
      width: theme.sizes.logoLg + theme.spacing.lg,
      height: theme.sizes.logoLg + theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.brandBlueTint9,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.xs,
    },
    title: {
      ...theme.typography.largeTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    subtitle: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    highlightsCard: {
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgSurface,
      overflow: 'hidden',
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
  });
  return styles;
}
