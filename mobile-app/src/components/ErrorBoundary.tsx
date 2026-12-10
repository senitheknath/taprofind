import React, { type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { si, ta } from '@/content/locales';
import { strings } from '@/content/strings';
import { usePreferencesStore } from '@/store/preferences';
import { border, colorTokens, radius, spacing, typography, type ColorPalette } from '@/theme/tokens';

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
      const styles = themeMode === 'dark' ? darkStyles : lightStyles;

      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.title}>{t.common.errorTitle}</Text>
            <Text style={styles.message}>{t.common.errorMessage}</Text>
            <Pressable
              style={styles.button}
              onPress={this.handleReset}
              accessibilityRole="button"
              accessibilityLabel={t.common.retry}
            >
              <Text style={styles.buttonText}>{t.common.retry}</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

function createStyles(palette: ColorPalette) {
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing['2xl'],
      backgroundColor: palette.bgCanvas,
    },
    card: {
      width: '100%',
      borderRadius: radius.lg,
      borderWidth: border.hairline,
      borderColor: palette.borderSubtle,
      backgroundColor: palette.bgSurface,
      padding: spacing['2xl'],
      alignItems: 'center',
    },
    title: {
      ...typography.screenTitle,
      color: palette.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    message: {
      ...typography.body,
      color: palette.textSecondary,
      textAlign: 'center',
      marginBottom: spacing['2xl'],
    },
    button: {
      minHeight: spacing.tapMin,
      minWidth: spacing.tapMin,
      paddingHorizontal: spacing['2xl'],
      borderRadius: radius.pill,
      backgroundColor: palette.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: {
      ...typography.bodyMedium,
      color: palette.textOnPrimary,
    },
  });
  return styles;
}

const lightStyles = createStyles(colorTokens.light);
const darkStyles = createStyles(colorTokens.dark);
