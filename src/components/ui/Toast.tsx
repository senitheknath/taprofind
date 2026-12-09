import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
import { Icon } from './Icon';

export interface ToastProps {
  visible: boolean;
  message: string;
  tone?: 'dark' | 'success' | 'warning' | 'danger';
  iconName?: IconName;
  durationMs?: number;
  onDismiss?: () => void;
}

/**
 * Floating feedback toast with single soft elevation and polite screen-reader announcement.
 */
export const Toast = React.memo(function Toast({
  visible,
  message,
  tone = 'dark',
  iconName,
  durationMs = 3000,
  onDismiss,
}: ToastProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    if (!visible || !onDismiss || durationMs <= 0) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, onDismiss, durationMs]);

  if (!visible || !message) return null;

  const containerStyle =
    tone === 'success'
      ? styles.success
      : tone === 'warning'
        ? styles.warning
        : tone === 'danger'
          ? styles.danger
          : styles.dark;

  const textStyle =
    tone === 'success'
      ? styles.successText
      : tone === 'warning'
        ? styles.warningText
        : tone === 'danger'
          ? styles.dangerText
          : styles.darkText;

  const iconColor =
    tone === 'success'
      ? theme.colors.semanticSuccess
      : tone === 'warning'
        ? theme.colors.semanticWarning
        : tone === 'danger'
          ? theme.colors.semanticDanger
          : theme.colors.textOnDark;

  return (
    <View style={[styles.toast, containerStyle]} accessibilityLiveRegion="polite">
      {iconName ? <Icon name={iconName} size={theme.sizes.iconSm} color={iconColor} /> : null}
      <Text style={[styles.text, textStyle]}>{message}</Text>
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.lg,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      ...theme.elevation.floating,
    },
    dark: {
      backgroundColor: theme.colors.bgHeroDark,
    },
    success: {
      backgroundColor: theme.colors.semanticSuccessBg,
    },
    warning: {
      backgroundColor: theme.colors.semanticWarningBg,
    },
    danger: {
      backgroundColor: theme.colors.semanticDangerBg,
    },
    text: {
      ...theme.typography.agency,
      flex: 1,
    },
    darkText: {
      color: theme.colors.textOnDark,
    },
    successText: {
      color: theme.colors.semanticSuccess,
    },
    warningText: {
      color: theme.colors.semanticWarning,
    },
    dangerText: {
      color: theme.colors.semanticDanger,
    },
  });
  return styles;
}
