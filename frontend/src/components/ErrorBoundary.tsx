import React, { type ErrorInfo, type ReactNode } from 'react';
import { si, ta } from '@/content/locales';
import { strings } from '@/content/strings';
import { usePreferencesStore } from '@/store/preferences';
import { colorTokens } from '@/theme/tokens';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Global ErrorBoundary that catches unexpected render errors and shows a generic
 * user-facing fallback respecting the active language and dark/light theme
 * without exposing stack traces or internal details.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Intentionally silent; never expose stack traces to the UI.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      const { selectedLanguage: lang, themeMode } = usePreferencesStore.getState();
      const t = lang === 'si' ? si : lang === 'ta' ? ta : strings;
      const palette = themeMode === 'dark' ? colorTokens.dark : colorTokens.light;

      return (
        <div
          className="flex min-h-screen items-center justify-center p-6"
          style={{ backgroundColor: palette.bgCanvas }}
        >
          <div
            className="w-full max-w-md rounded-2xl border p-6 text-center"
            style={{
              backgroundColor: palette.bgSurface,
              borderColor: palette.borderSubtle,
            }}
          >
            <h1 className="mb-2 text-lg font-medium" style={{ color: palette.textPrimary }}>
              {t.common.errorTitle}
            </h1>
            <p className="mb-6 text-[15px] leading-6" style={{ color: palette.textSecondary }}>
              {t.common.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              aria-label={t.common.retry}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-6 text-[15px] font-medium transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: palette.actionPrimary,
                color: palette.textOnPrimary,
              }}
            >
              {t.common.retry}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
