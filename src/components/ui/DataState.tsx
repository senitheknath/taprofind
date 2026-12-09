import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { Button } from './Button';
import { Icon } from './Icon';
import { LoadingState } from './LoadingState';

export function DataState({
  loading = false,
  error,
  empty = false,
  offline = false,
  onRetry,
  message,
}: {
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  offline?: boolean;
  onRetry?: () => unknown;
  message?: string;
}) {
  const t = useStrings();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (!loading && !error && !empty && !offline && !message) return null;

  const isError = !!error;
  const errorCode = (error as { code?: string } | null)?.code;
  const resolvedMessage =
    message ??
    (loading
      ? t.common.loading
      : error
        ? errorCode === 'app/offline'
          ? t.data.offlineWrite
          : errorCode === 'app/auth-required'
            ? t.auth.guestPromptSaved
            : t.data.error
        : offline
          ? t.data.offline
          : t.data.empty);

  return (
    <View
      style={[
        styles.box,
        isError ? styles.errorBox : offline ? styles.offlineBox : styles.neutralBox,
      ]}
      accessibilityLiveRegion="polite"
    >
      {loading ? (
        <LoadingState label={resolvedMessage} />
      ) : (
        <View style={styles.row}>
          <Icon
            name={isError ? 'Alert' : offline ? 'WifiOff' : 'Info'}
            size={theme.sizes.iconMd}
            color={isError ? theme.colors.semanticDanger : theme.colors.actionPrimary}
          />
          <Text style={[styles.text, isError && styles.errorText]}>{resolvedMessage}</Text>
        </View>
      )}
      {isError && onRetry ? (
        <Button
          label={t.common.retry}
          variant="secondary"
          pill
          size="sm"
          onPress={() => {
            void Promise.resolve(onRetry()).catch(() => undefined);
          }}
        />
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    box: {
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      padding: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    neutralBox: {
      backgroundColor: theme.colors.bgInset,
      borderColor: theme.colors.borderSubtle,
    },
    offlineBox: {
      backgroundColor: theme.colors.brandBlueTint6,
      borderColor: theme.colors.borderAccent,
    },
    errorBox: {
      backgroundColor: theme.colors.semanticDangerBg,
      borderColor: theme.colors.semanticDangerBorder,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    text: {
      ...theme.typography.footer,
      color: theme.colors.textSecondary,
      flex: 1,
    },
    errorText: {
      color: theme.colors.semanticDanger,
    },
  });
  return styles;
}
