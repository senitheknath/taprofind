import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { welcomeMotionTokens, welcomeTokens as tokens } from '@/theme/tokens';
import { WelcomeReveal } from './WelcomeMotion';

const welcomeBackground = require('../../../assets/welcome/background.jpg');

/**
 * Full-screen solid background image for the TaproFind welcome screen.
 */
export function WelcomeBackdrop() {
  return (
    <View
      style={styles.root}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <WelcomeReveal
        kind="background"
        delay={welcomeMotionTokens.background.delay}
        duration={welcomeMotionTokens.background.duration}
        style={styles.fill}
      >
        <Image
          source={welcomeBackground}
          resizeMode="cover"
          fadeDuration={0}
          accessible={false}
          accessibilityIgnoresInvertColors
          style={styles.image}
        />
      </WelcomeReveal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: tokens.primaryBlue,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
