import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface PaginationDotsProps {
  count: number;
  activeIndex: number;
}

export const PaginationDots = React.memo(function PaginationDots({
  count,
  activeIndex,
}: PaginationDotsProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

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

function createStyles(theme: Theme) {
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
      backgroundColor: theme.colors.actionPrimary,
    },
    inactiveDot: {
      width: theme.sizes.dotMd,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.dotInactive,
    },
  });
  return styles;
}
