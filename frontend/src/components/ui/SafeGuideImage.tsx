import React, { useMemo, useState, type CSSProperties } from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { validateMediaUrl } from '@/utils/safeMediaUrl';
import { Icon } from './Icon';

export interface SafeGuideImageProps {
  uri: string;
  alt?: string;
  style?: CSSProperties;
  className?: string;
}

export function SafeGuideImage({ uri, alt, style, className = '' }: SafeGuideImageProps) {
  const t = useStrings();
  const theme = useTheme();
  const check = useMemo(() => validateMediaUrl(uri), [uri]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !!check.normalizedUrl && failedUrl === check.normalizedUrl;

  if (!check.allowed || !check.normalizedUrl || failed) {
    return (
      <div
        role="img"
        aria-label={alt || t.data.mediaUnavailable}
        className="flex min-h-[96px] w-full flex-col items-center justify-center gap-1.5 rounded-[14px] border p-4 text-center"
        style={{
          backgroundColor: theme.colors.bgInset,
          borderColor: theme.colors.borderSubtle,
        }}
      >
        <Icon name="Info" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
        <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
          {alt || t.data.mediaUnavailable}
        </p>
      </div>
    );
  }

  return (
    <img
      data-testid="safe-guide-image"
      src={check.normalizedUrl}
      alt={alt || ''}
      loading="lazy"
      className={`h-[200px] w-full rounded-xl object-contain ${className}`}
      style={style}
      onError={() => setFailedUrl(check.normalizedUrl)}
    />
  );
}
