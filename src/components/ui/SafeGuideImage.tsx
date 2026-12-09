import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { validateMediaUrl } from '@/utils/safeMediaUrl';
import { Icon } from './Icon';

export interface SafeGuideImageProps {
  uri: string;
  alt?: string;
  style?: StyleProp<ImageStyle>;
}

/**
 * Renders guide media strictly from allowlisted HTTPS hosts with a safe accessible fallback
 * if the URL is rejected or the remote asset fails to load.
 */
export function SafeGuideImage({ uri, alt, style }: SafeGuideImageProps) {
  const t = useStrings();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const check = useMemo(() => validateMediaUrl(uri), [uri]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !!check.normalizedUrl && failedUrl === check.normalizedUrl;

  if (!check.allowed || !check.normalizedUrl || failed) {
    return (
      <View
        style={styles.fallback}
        accessible
        accessibilityRole="image"
        accessibilityLabel={alt || t.data.mediaUnavailable}
      >
        <Icon name="Info" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
        <Text style={styles.fallbackText}>{alt || t.data.mediaUnavailable}</Text>
      </View>
    );
  }

  return (
    <Image
      testID="safe-guide-image"
      accessibilityIgnoresInvertColors
      source={{ uri: check.normalizedUrl }}
      style={style ?? styles.image}
      accessible={!!alt}
      accessibilityLabel={alt || undefined}
      onError={() => setFailedUrl(check.normalizedUrl)}
    />
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    image: {
      width: '100%',
      height: theme.sizes.imagePreviewHeight,
      resizeMode: 'contain',
    },
    fallback: {
      width: '100%',
      minHeight: theme.sizes.tileMinHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.bgInset,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    fallbackText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
  });
  return styles;
}
