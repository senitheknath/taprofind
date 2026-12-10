import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleCheck, ClipboardList, Search } from 'lucide-react';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { welcomeTokens as tokens } from '@/theme/tokens';

function StepIcon({ stepNumber }: { stepNumber: number }) {
  if (stepNumber === 1) return <Search size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
  if (stepNumber === 2) return <ClipboardList size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
  return <CircleCheck size={22} strokeWidth={1.75} color={tokens.deepBlue} />;
}

export default function IntroPage() {
  const strings = useStrings();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { logoSize, contentInsets } = useOnboardingLayout();
  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);

  const handleSkip = useCallback(() => {
    if (user) {
      completeOnboarding();
      navigate('/', { replace: true });
      return;
    }
    navigate('/welcome', { replace: true });
  }, [completeOnboarding, navigate, user]);

  return (
    <div
      className="relative flex min-h-screen flex-col"
      style={{ backgroundColor: tokens.primaryBlue }}
    >
      <WelcomeBackdrop />

      <div
        className="relative z-10 mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-between gap-5"
        style={contentInsets}
      >
        <div className="flex w-full flex-col items-center">
          <WelcomeLogo size={logoSize} accessibilityLabel={strings.welcome.logoA11y} />
          <h1
            className="mt-4 text-center text-2xl font-semibold tracking-tight"
            style={{ color: tokens.white }}
          >
            {strings.onboarding.page1Title}
          </h1>
          <p
            className="mt-1 px-2 text-center text-[14px] leading-5"
            style={{ color: tokens.secondaryText }}
          >
            {strings.onboarding.page1Subtitle}
          </p>

          <div className="mt-5 flex w-full flex-col gap-3">
            {strings.onboarding.page1Steps.map((step) => (
              <div
                key={step.stepNumber}
                className="flex items-center gap-4 rounded-[20px] border px-4 py-3.5 shadow-lg"
                style={{
                  backgroundColor: tokens.surfaceCard,
                  borderColor: tokens.logoBorder,
                }}
              >
                <div
                  aria-hidden="true"
                  className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px]"
                  style={{ backgroundColor: tokens.surfaceTagBg }}
                >
                  <StepIcon stepNumber={step.stepNumber} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[16.5px] font-semibold" style={{ color: tokens.darkNavy }}>
                    {step.title}
                  </p>
                  <p
                    className="mt-0.5 text-[13.5px] leading-5"
                    style={{ color: tokens.surfaceTextMuted }}
                  >
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex w-full max-w-[420px] flex-col items-center gap-2">
          <PaginationDots count={3} activeIndex={1} inverse />
          <div className="mt-1 w-full">
            <WelcomeAction
              label={strings.common.continue}
              onPress={() => navigate('/welcome')}
            />
          </div>
          <WelcomeAction
            label={strings.onboarding.skipForNow}
            onPress={handleSkip}
            secondary
          />
        </div>
      </div>
    </div>
  );
}
