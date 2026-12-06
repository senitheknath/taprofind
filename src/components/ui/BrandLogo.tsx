import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { useStrings } from '@/content/useStrings';

const artwork = {
  mark: { source: require('../../../assets/taprof-mark-blue.png'), ratio: 1 },
  wordmark: { source: require('../../../assets/taprof-wordmark-blue.png'), ratio: 935 / 233 },
  inverseWordmark: { source: require('../../../assets/taprof-wordmark-white.png'), ratio: 836 / 194 },
};

export function BrandLogo({ variant, width, decorative = false }: {
  variant: keyof typeof artwork;
  width: number;
  decorative?: boolean;
}) {
  const { app } = useStrings();
  const { source, ratio } =
    variant === 'mark' ? artwork.mark :
    variant === 'wordmark' ? artwork.wordmark : artwork.inverseWordmark;
  return (
    <Image
      source={source}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : app.name}
      style={[styles.image, { width, aspectRatio: ratio }]}
    />
  );
}

const styles = StyleSheet.create({
  image: { maxWidth: '100%', flexShrink: 1 },
});
