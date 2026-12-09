import React, { useMemo } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeLanguageSelector } from '@/components/welcome/WelcomeLanguageSelector';
import { WelcomeReveal } from '@/components/welcome/WelcomeMotion';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { fontFamilies, welcomeTokens as tokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';

const landmarks = require('../../../assets/welcome/landmarks.webp');
const logo = require('../../../assets/welcome/logo.png');

/** The existing first onboarding route also serves as the citizen welcome screen. */
export default function LanguageSelectScreen() {
  const theme = useTheme();
  const { welcome } = useStrings();
  const router = useRouter();
  const auth = useAuth();
  const completeOnboarding = usePreferencesStore((state) => state.completeOnboarding);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const portrait = height > width;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const contentInsets = useMemo(
    () => ({
      paddingTop: Math.max(insets.top, 20),
      paddingBottom: Math.max(insets.bottom, 16),
      paddingLeft: Math.max(insets.left, width < 380 ? 20 : 28),
      paddingRight: Math.max(insets.right, width < 380 ? 20 : 28),
    }),
    [insets.top, insets.bottom, insets.left, insets.right, width],
  );
  // Retain the complete landscape in portrait, including its central vanishing point.
  const artworkStyle = useMemo(
    () =>
      portrait
        ? {
            width,
            height: (width * 1080) / 1920,
            top: Math.max(240, height * 0.36),
          }
        : { position: 'absolute' as const, top: 0, bottom: 0, left: 0, right: 0 },
    [portrait, width, height],
  );
  const enterGuest = () => {
    completeOnboarding();
    if (!auth.user) auth.enterGuestMode();
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <WelcomeReveal kind="background" duration={800} style={styles.background}>
        <Image
          source={landmarks}
          resizeMode={portrait ? 'contain' : 'cover'}
          accessible={false}
          accessibilityIgnoresInvertColors
          style={[styles.artwork, artworkStyle]}
        />
        <View style={styles.scrim} />
      </WelcomeReveal>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentInsets]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.top}>
          <WelcomeLanguageSelector />
        </View>
        <View style={[styles.brand, portrait && styles.portraitBrand]}>
          <WelcomeReveal kind="logo" delay={200} duration={700}>
            <View style={styles.logoFrame}>
              <Image
                source={logo}
                resizeMode="contain"
                style={styles.logo}
                accessible={false}
                accessibilityIgnoresInvertColors
              />
            </View>
          </WelcomeReveal>
          <WelcomeReveal delay={350}>
            <Text accessibilityRole="header" style={styles.brandTitle}>
              TaproFind
            </Text>
          </WelcomeReveal>
          <WelcomeReveal delay={450}>
            <Text style={styles.tagline}>{welcome.tagline}</Text>
          </WelcomeReveal>
        </View>
        <View style={[styles.bottom, portrait && styles.portraitBottom]}>
          <WelcomeReveal delay={650}>
            <Text accessibilityRole="header" style={styles.headline}>
              {welcome.headline}
            </Text>
          </WelcomeReveal>
          <WelcomeReveal delay={750}>
            <Text style={styles.description}>{welcome.description}</Text>
          </WelcomeReveal>
          <WelcomeReveal delay={850} duration={450} style={styles.primaryAction}>
            <WelcomeAction
              label={welcome.getStarted}
              onPress={() => router.push('/(onboarding)/intro-1')}
            />
          </WelcomeReveal>
          <WelcomeReveal delay={950} duration={450}>
            <WelcomeAction label={welcome.guest} onPress={enterGuest} secondary />
          </WelcomeReveal>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: tokens.artworkBlue },
    background: {
      ...{ position: 'absolute' as const, top: 0, bottom: 0, left: 0, right: 0 },
      overflow: 'hidden',
    },
    artwork: { position: 'absolute' },
    scrim: {
      ...{ position: 'absolute' as const, top: 0, bottom: 0, left: 0, right: 0 },
      backgroundColor: tokens.scrim,
    },
    scroll: { flex: 1 },
    content: { flexGrow: 1, alignItems: 'center' },
    top: { width: '100%', alignItems: 'center' },
    brand: {
      flexGrow: 1,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 32,
      paddingBottom: 32,
    },
    portraitBrand: {
      minHeight: 300,
      justifyContent: 'flex-start',
      paddingTop: 40,
      paddingBottom: 100,
    },
    logoFrame: {
      width: 112,
      height: 112,
      borderRadius: 28,
      backgroundColor: tokens.white,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    logo: { width: 100, height: 100 },
    brandTitle: {
      fontFamily: fontFamilies.headingSemiBold,
      fontSize: 28,
      lineHeight: 38,
      color: tokens.white,
      textAlign: 'center',
      letterSpacing: -0.7,
    },
    tagline: {
      ...theme.typography.body,
      color: tokens.secondary,
      textAlign: 'center',
      paddingTop: 8,
      maxWidth: tokens.maxContentWidth,
      minHeight: 64,
    },
    bottom: {
      width: '100%',
      maxWidth: tokens.maxContentWidth,
      paddingTop: 24,
      alignSelf: 'center',
    },
    portraitBottom: { marginTop: 'auto', paddingTop: 32 },
    headline: {
      ...theme.typography.largeTitle,
      color: tokens.white,
      textAlign: 'center',
      minHeight: 86,
    },
    description: {
      ...theme.typography.body,
      color: tokens.secondary,
      textAlign: 'center',
      minHeight: 76,
      paddingTop: 4,
      paddingHorizontal: 8,
    },
    primaryAction: { marginTop: 10, marginBottom: 8 },
  });
  return styles;
}
