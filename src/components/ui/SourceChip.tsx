import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { safeOpenUrl } from '@/utils/safeOpenUrl';
import { Icon } from './Icon';

export interface SourceChipProps {
  sourceDomain: string;
  sourceUrl?: string;
}

export const SourceChip = React.memo(function SourceChip({
  sourceDomain,
  sourceUrl,
}: SourceChipProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const label = `${strings.search.sourcePrefix} ${sourceDomain}`;

  const handlePress = useCallback(() => {
    if (sourceUrl) {
      haptics.selection();
      void safeOpenUrl(sourceUrl);
    }
  }, [sourceUrl]);

  if (!sourceUrl) {
    return (
      <View style={styles.pill} accessible accessibilityLabel={label}>
        <Icon name="Shield" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
        <Text maxFontSizeMultiplier={1.25} style={styles.label}>
          {label}
        </Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.touchTarget, pressed && styles.pressed]}
    >
      <View style={styles.pill}>
        <Icon name="Shield" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
        <Text maxFontSizeMultiplier={1.25} style={styles.label}>
          {label}
        </Text>
        <Icon name="ArrowUpRight" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
      </View>
    </Pressable>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    touchTarget: {
      minHeight: theme.spacing.tapMin,
      minWidth: theme.spacing.tapMin,
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.bgInset,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    label: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textLink,
    },
    pressed: {
      opacity: 0.75,
    },
  });
  return styles;
}
