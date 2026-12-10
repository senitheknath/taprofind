import React from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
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

  const bg = isError
    ? theme.colors.semanticDangerBg
    : offline
      ? theme.colors.brandBlueTint6
      : theme.colors.bgInset;

  const borderColor = isError
    ? theme.colors.semanticDangerBorder
    : offline
      ? theme.colors.borderAccent
      : theme.colors.borderSubtle;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2.5 rounded-2xl border p-3.5"
      style={{ backgroundColor: bg, borderColor }}
    >
      {loading ? (
        <LoadingState label={resolvedMessage} />
      ) : (
        <div className="flex items-center gap-2.5">
          <Icon
            name={isError ? 'Alert' : offline ? 'WifiOff' : 'Info'}
            size={theme.sizes.iconMd}
            color={isError ? theme.colors.semanticDanger : theme.colors.actionPrimary}
          />
          <p
            className="flex-1 text-[13px] leading-5"
            style={{ color: isError ? theme.colors.semanticDanger : theme.colors.textSecondary }}
          >
            {resolvedMessage}
          </p>
        </div>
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
    </div>
  );
}
