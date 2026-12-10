import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { WelcomeReveal } from '@/components/welcome/WelcomeMotion';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { welcomeMotionTokens, welcomeTokens as tokens } from '@/theme/tokens';

export default function WelcomePage() {
  const strings = useStrings();
  const { welcome, auth: authStrings } = strings;
  const navigate = useNavigate();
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
      navigate('/', { replace: true });
    }
  }, [auth.user, completeOnboarding, navigate]);

  const enterApp = useCallback(() => {
    if (busy) return;
    completeOnboarding();
    if (!auth.user) auth.enterGuestMode();
    navigate('/', { replace: true });
  }, [auth, busy, completeOnboarding, navigate]);

  const handleGoogleLogin = useCallback(async () => {
    if (busy || auth.setupError) return;
    if (auth.user) {
      completeOnboarding();
      navigate('/', { replace: true });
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
  }, [auth, busy, completeOnboarding, navigate]);

  const statusNotice = auth.setupError
    ? authStrings.setupUnavailable
    : loginFailed
      ? authStrings.loginError
      : null;

  return (
    <div
      className="relative flex min-h-screen flex-col"
      style={{ backgroundColor: tokens.primaryBlue }}
    >
      <WelcomeBackdrop />

      <div
        className="relative z-10 mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-between"
        style={contentInsets}
      >
        <div className="flex w-full flex-col items-center">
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
            style={{ marginTop: 22 }}
          >
            <h1
              className={`text-center font-semibold tracking-tight ${
                isTablet ? 'text-[42px] leading-[50px]' : 'text-[36px] leading-[44px]'
              }`}
              style={{ color: tokens.white }}
            >
              {welcome.brandName}
            </h1>
          </WelcomeReveal>

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.description.delay}
            duration={welcomeMotionTokens.description.duration}
            style={{ marginTop: 10 }}
          >
            <p
              className="whitespace-pre-line px-2 text-center text-base leading-6"
              style={{ color: tokens.secondaryText }}
            >
              {`${welcome.descriptionLine1}\n${welcome.descriptionLine2}`}
            </p>
          </WelcomeReveal>
        </div>

        <div className="flex w-full max-w-[420px] flex-col items-center gap-3 pt-6">
          {statusNotice ? (
            <p
              role="status"
              aria-live="polite"
              className="px-3 text-center text-[13.5px] font-medium"
              style={{ color: tokens.white }}
            >
              {statusNotice}
            </p>
          ) : null}

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.primaryAction.delay}
            duration={welcomeMotionTokens.primaryAction.duration}
            style={{ width: '100%' }}
          >
            <WelcomeAction label={welcome.getStarted} onPress={enterApp} disabled={busy} />
          </WelcomeReveal>

          <WelcomeReveal
            kind="text"
            delay={welcomeMotionTokens.primaryAction.delay + 70}
            duration={welcomeMotionTokens.primaryAction.duration}
            style={{ width: '100%' }}
          >
            <WelcomeAction
              label={welcome.loginWithGoogle}
              variant="google"
              onPress={() => void handleGoogleLogin()}
              disabled={busy || !!auth.setupError}
            />
          </WelcomeReveal>
        </div>
      </div>
    </div>
  );
}
