import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { welcomeTokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface PaginationDotsProps {
  count: number;
  activeIndex: number;
  inverse?: boolean;
}

export const PaginationDots = React.memo(function PaginationDots({
  count,
  activeIndex,
  inverse = false,
}: PaginationDotsProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme, inverse), [theme, inverse]);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: count, now: activeIndex + 1 }}
    >
      {Array.from({ length: count }, (_, idx) => {
        const isActive = idx === activeIndex;
        return <View key={idx} style={isActive ? styles.activeDot : styles.inactiveDot} />;
      })}
    </View>
  );
});

function createStyles(theme: Theme, inverse: boolean) {
  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    activeDot: {
      width: theme.sizes.dotActiveWidth,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: inverse ? welcomeTokens.white : theme.colors.actionPrimary,
    },
    inactiveDot: {
      width: theme.sizes.dotMd,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: inverse ? welcomeTokens.dotInactive : theme.colors.dotInactive,
    },
  });
  return styles;
}
