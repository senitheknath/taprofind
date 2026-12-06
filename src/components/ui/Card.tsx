import React, { useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  noPadding?: boolean;
  variant?: 'surface' | 'inset' | 'floating';
}

export const Card = React.memo(function Card({
  children,
  style,
  noPadding = false,
  variant = 'surface',
}: CardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const variantStyle =
    variant === 'inset'
      ? styles.inset
      : variant === 'floating'
        ? styles.floating
        : styles.surface;

  return (
    <View style={[styles.base, variantStyle, noPadding ? styles.noPadding : styles.padded, style]}>
      {children}
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    base: {
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
    },
    surface: {
      backgroundColor: theme.colors.bgSurface,
    },
    inset: {
      backgroundColor: theme.colors.bgInset,
    },
    floating: {
      backgroundColor: theme.colors.bgElevated,
      ...theme.elevation.floating,
    },
    padded: {
      padding: theme.spacing.lg,
    },
    noPadding: {
      padding: 0,
    },
  });
  return styles;
}
