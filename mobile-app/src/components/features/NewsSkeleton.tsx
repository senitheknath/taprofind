import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme, type Theme } from '@/theme/useTheme';

const ROWS = [0, 1, 2, 3, 4] as const;

export function NewsSkeleton({ count = 5 }: { count?: number }) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const items = ROWS.slice(0, Math.max(1, Math.min(count, ROWS.length)));

  return (
    <View style={styles.container}>
      {items.map((idx) => (
        <View key={idx}>
          <View style={styles.row}>
            <Skeleton width={92} height={92} rounded="md" />
            <View style={styles.textCol}>
              <Skeleton width="92%" height={16} />
              <Skeleton width="74%" height={16} />
              <Skeleton width="86%" height={12} />
              <Skeleton width="42%" height={12} />
            </View>
          </View>
          {idx < items.length - 1 ? <View style={styles.divider} /> : null}
        </View>
      ))}
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    textCol: {
      flex: 1,
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xxs,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg,
    },
  });
  return styles;
}
