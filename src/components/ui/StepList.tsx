import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { OnboardingStep } from '@/domain/types';
import { welcomeTokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface StepListProps {
  steps: readonly OnboardingStep[];
  tone?: 'theme' | 'welcome';
}

export const StepList = React.memo(function StepList({ steps, tone = 'theme' }: StepListProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme, tone === 'welcome'), [theme, tone]);

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <View key={step.stepNumber} style={styles.stepRow}>
            <View style={styles.timelineCol}>
              <View style={styles.circle}>
                <Text maxFontSizeMultiplier={1.2} style={styles.circleNumber}>
                  {step.stepNumber}
                </Text>
              </View>
              {!isLast ? <View style={styles.connectorLine} /> : null}
            </View>
            <View style={[styles.textCol, isLast ? styles.lastTextCol : styles.spacedTextCol]}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
});

function createStyles(theme: Theme, isWelcome: boolean) {
  const styles = StyleSheet.create({
    container: {
      width: '100%',
    },
    stepRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: theme.spacing.md,
    },
    timelineCol: {
      width: theme.sizes.stepCircle,
      alignItems: 'center',
    },
    circle: {
      width: theme.sizes.stepCircle,
      height: theme.sizes.stepCircle,
      borderRadius: theme.radius.pill,
      backgroundColor: isWelcome ? welcomeTokens.primaryBlue : theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleNumber: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: isWelcome ? welcomeTokens.white : theme.colors.textOnPrimary,
      fontVariant: ['tabular-nums'],
    },
    connectorLine: {
      width: theme.sizes.trackWidth,
      flex: 1,
      minHeight: theme.spacing.lg,
      backgroundColor: isWelcome ? welcomeTokens.surfaceBorder : theme.colors.borderSubtle,
      marginVertical: theme.spacing.xs,
    },
    textCol: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    spacedTextCol: {
      paddingBottom: theme.spacing.lg,
    },
    lastTextCol: {
      paddingBottom: 0,
    },
    stepTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: isWelcome ? welcomeTokens.darkNavy : theme.colors.textPrimary,
    },
    stepDescription: {
      ...theme.typography.footer,
      color: isWelcome ? welcomeTokens.surfaceTextMuted : theme.colors.textSecondary,
    },
  });
  return styles;
}
