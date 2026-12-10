import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import type { ServiceType } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface BadgeProps {
  type: ServiceType;
}

export const Badge = React.memo(function Badge({ type }: BadgeProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const label =
    type === 'form'
      ? strings.search.badges.form
      : type === 'gazette'
        ? strings.search.badges.gazette
        : strings.search.badges.guide;

  const containerVariantStyle =
    type === 'form'
      ? styles.formContainer
      : type === 'gazette'
        ? styles.gazetteContainer
        : styles.guideContainer;

  const textVariantStyle =
    type === 'form' ? styles.formText : type === 'gazette' ? styles.gazetteText : styles.guideText;

  return (
    <View style={[styles.base, containerVariantStyle]}>
      <Text maxFontSizeMultiplier={1.25} style={[styles.text, textVariantStyle]}>
        {label}
      </Text>
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.xs,
      borderWidth: theme.border.hairline,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    guideContainer: {
      backgroundColor: theme.colors.brandBlueTint9,
      borderColor: theme.colors.borderAccent,
    },
    formContainer: {
      backgroundColor: theme.colors.bgField,
      borderColor: theme.colors.borderSubtle,
    },
    gazetteContainer: {
      backgroundColor: theme.colors.brandBlueTint6,
      borderColor: theme.colors.borderSubtle,
    },
    text: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      letterSpacing: 0.4,
    },
    guideText: {
      color: theme.colors.textLink,
    },
    formText: {
      color: theme.colors.textPrimary,
    },
    gazetteText: {
      color: theme.colors.textSecondary,
    },
  });
  return styles;
}
