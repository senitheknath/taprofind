import React, { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { welcomeTokens as tokens } from '@/theme/tokens';

const logoMark = require('../../../assets/welcome/logo.png');

export interface WelcomeLogoProps {
  size: number;
  accessibilityLabel?: string;
}

/**
 * Shared white squircle logo container used across the welcome and onboarding screens.
 */
export function WelcomeLogo({ size, accessibilityLabel }: WelcomeLogoProps) {
  const dimensions = useMemo(
    () => ({
      frame: {
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.25),
      },
      image: {
        width: Math.round(size * 0.76),
        height: Math.round(size * 0.76),
      },
    }),
    [size],
  );

  return (
    <View
      style={[styles.frame, dimensions.frame]}
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <Image
        source={logoMark}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
        accessibilityIgnoresInvertColors
        style={dimensions.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: tokens.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: tokens.logoShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 8,
  },
});
