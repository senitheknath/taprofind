import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useViewportDimensions } from '@/components/ui/WebViewportShell';

/**
 * Shared layout metrics across all three onboarding screens (language, intro-1, welcome)
 * so the TaproFind logo renders at the exact same size, horizontal center, and vertical
 * position across every step.
 */
export function useOnboardingLayout() {
  const { width, height } = useViewportDimensions();
  const insets = useSafeAreaInsets();

  const isCompact = width < 380 || height < 680;
  const isTablet = width >= 768;
  const logoSize = isTablet ? 116 : isCompact ? 96 : 108;

  const contentInsets = useMemo(() => {
    const horizontalPadding = Math.max(
      Math.max(insets.left, insets.right),
      isTablet ? 40 : isCompact ? 20 : 24,
    );
    const paddingTop = Math.max(
      insets.top + 28,
      Math.round(height * (isCompact ? 0.055 : 0.085)),
    );
    const paddingBottom = Math.max(insets.bottom + 18, 24);

    return {
      paddingTop,
      paddingBottom,
      paddingLeft: horizontalPadding,
      paddingRight: horizontalPadding,
    };
  }, [height, insets.bottom, insets.left, insets.right, insets.top, isCompact, isTablet]);

  return { width, height, isCompact, isTablet, logoSize, contentInsets };
}
