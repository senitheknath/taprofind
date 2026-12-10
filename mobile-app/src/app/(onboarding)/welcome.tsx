import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { WelcomeReveal } from '@/components/welcome/WelcomeMotion';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { fontFamilies, welcomeMotionTokens, welcomeTokens as tokens } from '@/theme/tokens';

/**
 * TaproFind Welcome / Get Started & Google Sign-In Screen (Step 3 of Onboarding).
 *
 * Uses the exact same fixed top logo slot as language and intro-1, paired with
 * Get started, Login with Google, and Continue as guest actions at the bottom.
 */
export default function WelcomeScreen() {
  const strings = useStrings();
  const { welcome, auth: authStrings } = strings;
  const router = useRouter();
  const auth = useAuth();
  const completeOnboarding = usePreferencesStore((state) => state.completeOnboarding);
  const { isTablet, logoSize, contentInsets } = useOnboardingLayout();

  const [busy, setBusy] = useState(false);
  const [loginFailed, setLoginFailed] = useState(false);
  const awaitingSignIn = useRef(false);

  useEffect(() => {
    if (awaitingSignIn.current && auth.user) {
      awaitingSignIn.current = false;
      completeOnboarding();
      router.replace('/(tabs)');
    }
  }, [auth.user, completeOnboarding, router]);

  const enterApp = useCallback(() => {
    if (busy) return;
    completeOnboarding();
    if (!auth.user) auth.enterGuestMode();
    router.replace('/(tabs)');
  }, [auth, busy, completeOnboarding, router]);

  const handleGoogleLogin = useCallback(async () => {
    if (busy || auth.setupError) return;
    if (auth.user) {
      completeOnboarding();
      router.replace('/(tabs)');
      return;
    }
    setBusy(true);
    setLoginFailed(false);
    awaitingSignIn.current = true;
    try {
      await auth.login();
    } catch {
      awaitingSignIn.current = false;
      setLoginFailed(true);
    } finally {
      setBusy(false);
    }
  }, [auth, busy, completeOnboarding, router]);

  const statusNotice = auth.setupError
    ? authStrings.setupUnavailable
    : loginFailed
      ? authStrings.loginError
      : null;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <WelcomeBackdrop />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, contentInsets]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top branding section — aligned identically to language & intro-1 */}
        <View style={styles.brandingSection}>
          <WelcomeReveal
            kind="logo"
            delay={welcomeMotionTokens.logo.delay}
            duration={welcomeMotionTokens.logo.duration}
          >
            <WelcomeLogo size={logoSize} accessibilityLabel={welcome.logoA11y} />
          </WelcomeReveal>

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.title.delay}
            duration={welcomeMotionTokens.title.duration}
            translateY={welcomeMotionTokens.title.translateY}
            style={styles.titleWrap}
          >
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
              style={isTablet ? styles.brandTitleTablet : styles.brandTitle}
            >
              {welcome.brandName}
            </Text>
          </WelcomeReveal>

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.description.delay}
            duration={welcomeMotionTokens.description.duration}
            translateY={welcomeMotionTokens.description.translateY}
            style={styles.descriptionWrap}
          >
            <Text maxFontSizeMultiplier={1.35} style={styles.description}>
              {`${welcome.descriptionLine1}\n${welcome.descriptionLine2}`}
            </Text>
          </WelcomeReveal>
        </View>

        {/* Bottom action dock: Get started, Login with Google, Continue as guest */}
        <View style={styles.actionsSection}>
          {statusNotice ? (
            <Text accessibilityLiveRegion="polite" style={styles.statusNotice}>
              {statusNotice}
            </Text>
          ) : null}

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.primaryAction.delay}
            duration={welcomeMotionTokens.primaryAction.duration}
            translateY={welcomeMotionTokens.primaryAction.translateY}
            style={styles.actionWrap}
          >
            <WelcomeAction label={welcome.getStarted} onPress={enterApp} disabled={busy} />
          </WelcomeReveal>

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.primaryAction.delay + 70}
            duration={welcomeMotionTokens.primaryAction.duration}
            translateY={welcomeMotionTokens.primaryAction.translateY}
            style={styles.actionWrap}
          >
            <WelcomeAction
              label={welcome.loginWithGoogle}
              variant="google"
              onPress={() => {
                void handleGoogleLogin();
              }}
              disabled={busy || !!auth.setupError}
            />
          </WelcomeReveal>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.primaryBlue,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandingSection: {
    width: '100%',
    maxWidth: tokens.maxContentWidth,
    alignItems: 'center',
  },
  titleWrap: {
    marginTop: 22,
  },
  brandTitle: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.9,
    color: tokens.white,
    textAlign: 'center',
  },
  brandTitleTablet: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 42,
    lineHeight: 50,
    letterSpacing: -1,
    color: tokens.white,
    textAlign: 'center',
  },
  descriptionWrap: {
    marginTop: 10,
    paddingHorizontal: 8,
  },
  description: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.1,
    color: tokens.secondaryText,
    textAlign: 'center',
  },
  actionsSection: {
    width: '100%',
    maxWidth: tokens.maxButtonWidth,
    alignItems: 'center',
    paddingTop: 24,
    gap: 12,
  },
  actionWrap: {
    width: '100%',
  },
  statusNotice: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.white,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
});
