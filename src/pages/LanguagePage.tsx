import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/ui/Icon';
import { PaginationDots } from '@/components/ui/PaginationDots';
import { WelcomeAction } from '@/components/welcome/WelcomeAction';
import { WelcomeBackdrop } from '@/components/welcome/WelcomeBackdrop';
import { WelcomeLogo } from '@/components/welcome/WelcomeLogo';
import { useOnboardingLayout } from '@/components/welcome/onboardingLayout';
import { useStrings } from '@/content/useStrings';
import type { LanguageCode } from '@/domain/types';
import { usePreferencesStore } from '@/store/preferences';
import { welcomeTokens as tokens } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface LanguageOptionItem {
  code: LanguageCode;
  title: string;
  subtitle: string;
  a11yLabel: string;
}

export default function LanguagePage() {
  const strings = useStrings();
  const navigate = useNavigate();
  const { logoSize, contentInsets } = useOnboardingLayout();

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);
  const setSelectedLanguage = usePreferencesStore((s) => s.setSelectedLanguage);

  const options: LanguageOptionItem[] = useMemo(
    () => [
      { code: 'en', title: 'English', subtitle: 'English', a11yLabel: strings.languageSelect.options.en },
      { code: 'si', title: 'සිංහල', subtitle: 'Sinhala', a11yLabel: strings.languageSelect.options.si },
      { code: 'ta', title: 'தமிழ்', subtitle: 'Tamil', a11yLabel: strings.languageSelect.options.ta },
    ],
    [strings],
  );

  const handleSelectOption = useCallback(
    (code: LanguageCode) => {
      haptics.selection();
      setSelectedLanguage(code);
    },
    [setSelectedLanguage],
  );

  return (
    <div
      className="relative flex min-h-screen flex-col"
      style={{ backgroundColor: tokens.primaryBlue }}
    >
      <WelcomeBackdrop />

      <div
        className="relative z-10 mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-between gap-6"
        style={contentInsets}
      >
        <div className="flex w-full flex-col items-center">
          <WelcomeLogo size={logoSize} accessibilityLabel={strings.welcome.logoA11y} />
          <h1
            className="mt-4 text-center text-[34px] font-semibold tracking-tight"
            style={{ color: tokens.white }}
          >
            {strings.welcome.brandName}
          </h1>

          <div className="mt-6 flex w-full flex-col gap-2">
            <p
              className="px-1 text-[15.5px] font-semibold"
              style={{ color: tokens.secondaryText }}
            >
              {strings.languageSelect.labelLine1} {strings.languageSelect.labelLine2}
            </p>
            <div className="flex w-full flex-col gap-3" role="radiogroup">
              {options.map((opt) => {
                const selected = selectedLanguage === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={opt.a11yLabel}
                    onClick={() => handleSelectOption(opt.code)}
                    className="flex h-[70px] w-full cursor-pointer items-center gap-3 rounded-[18px] border-2 px-5 text-left shadow-lg transition-all duration-150 hover:brightness-[0.98]"
                    style={{
                      backgroundColor: selected ? tokens.white : tokens.surfaceCard,
                      borderColor: selected ? tokens.selectedRing : 'transparent',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[17px] font-semibold"
                        style={{ color: tokens.darkNavy }}
                      >
                        {opt.title}
                      </p>
                      <p
                        className="truncate text-[13px]"
                        style={{ color: tokens.surfaceTextMuted }}
                      >
                        {opt.subtitle}
                      </p>
                    </div>
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px]"
                      style={{
                        backgroundColor: selected ? tokens.primaryBlue : 'transparent',
                        borderColor: selected ? tokens.primaryBlue : tokens.surfaceBorder,
                      }}
                    >
                      {selected ? <Icon name="Check" size={14} color={tokens.white} /> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex w-full max-w-[420px] flex-col items-center gap-3">
          <PaginationDots count={3} activeIndex={0} inverse />
          <WelcomeAction
            label={strings.common.continue}
            onPress={() => navigate('/onboarding/intro')}
          />
          <p
            className="px-2 text-center text-xs leading-5"
            style={{ color: tokens.secondaryText }}
          >
            {strings.languageSelect.footer}
          </p>
        </div>
      </div>
    </div>
  );
}
