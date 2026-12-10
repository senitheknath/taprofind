import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from '@/components/ui/Icon';
import { useViewportDimensions } from '@/components/ui/WebViewportShell';
import { welcomeTokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';

const headerLight = require('../../../assets/home/header-light.jpg');
const headerDark = require('../../../assets/home/header-dark.jpg');

export interface HomeSkylineHeaderProps {
  initials: string;
  greeting: string;
  displayName: string;
  avatarA11y: string;
  languageA11y: string;
  onPressProfile: () => void;
  onPressLanguage: () => void;
}

/**
 * Full-bleed Sri Lankan architectural skyline header for the top of the Home screen.
 * Fills edge-to-edge from y=0 behind the status bar in both Light and Dark modes
 * with zero top seam and a smooth bottom fade right into the page canvas.
 */
export function HomeSkylineHeader({
  initials,
  greeting,
  displayName,
  avatarA11y,
  languageA11y,
  onPressProfile,
  onPressLanguage,
}: HomeSkylineHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useViewportDimensions();
  const isDark = theme.mode === 'dark';
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  const containerLayout = useMemo(() => {
    const topPadding = insets.top + theme.spacing.md;
    const skylineBand = Math.round(Math.max(156, Math.min(width * 0.43, 210)));
    return {
      height: insets.top + skylineBand,
      paddingTop: topPadding,
    };
  }, [insets.top, theme.spacing.md, width]);

  return (
    <View style={[styles.container, containerLayout]}>
      {/* Full-bleed architectural skyline artwork filling from top=0 to bottom=0 */}
      <View
        style={styles.backdrop}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image
          source={isDark ? headerDark : headerLight}
          resizeMode="cover"
          fadeDuration={0}
          accessible={false}
          accessibilityIgnoresInvertColors
          style={styles.artwork}
        />

        {/* Soft airy top tint (light mode) + seamless bottom fade into bgCanvas */}
        <Svg
          style={styles.gradient}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <Defs>
            <LinearGradient id="homeHeaderFade" x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset="0"
                stopColor={isDark ? welcomeTokens.homeSkyDark : welcomeTokens.homeSkyLight}
                stopOpacity={isDark ? '0.68' : '0.72'}
              />
              <Stop
                offset="0.28"
                stopColor={isDark ? welcomeTokens.homeSkyDark : welcomeTokens.homeSkyLight}
                stopOpacity={isDark ? '0.18' : '0.26'}
              />
              <Stop offset="0.54" stopColor={theme.colors.bgCanvas} stopOpacity="0" />
              <Stop offset="0.82" stopColor={theme.colors.bgCanvas} stopOpacity="0.72" />
              <Stop offset="1" stopColor={theme.colors.bgCanvas} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#homeHeaderFade)" />
        </Svg>
      </View>

      {/* Top Citizen Greeting Bar */}
      <View style={styles.greetingBar}>
        <Pressable
          onPress={onPressProfile}
          accessibilityRole="button"
          accessibilityLabel={avatarA11y}
          style={({ pressed }) => [styles.userIdentity, pressed && styles.pressed]}
        >
          <View style={styles.avatarCircle}>
            <Text maxFontSizeMultiplier={1.15} style={styles.avatarInitials}>
              {initials}
            </Text>
          </View>
          <View style={styles.greetingCopy}>
            <Text numberOfLines={1} style={styles.greetingLine}>
              {greeting}
            </Text>
            <Text numberOfLines={1} style={styles.userName}>
              {displayName}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onPressLanguage}
          accessibilityRole="button"
          accessibilityLabel={languageA11y}
          style={({ pressed }) => [styles.topCircleBtn, pressed && styles.pressed]}
        >
          <Icon name="Globe" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
          <View style={styles.topCircleDot} />
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme: Theme, isDark: boolean) {
  const styles = StyleSheet.create({
    container: {
      width: '100%',
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: isDark ? welcomeTokens.homeSkyDark : welcomeTokens.homeSkyLight,
      paddingHorizontal: theme.spacing.lg,
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    artwork: {
      width: '100%',
      height: '100%',
    },
    gradient: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    greetingBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    userIdentity: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    avatarCircle: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    greetingCopy: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    greetingLine: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
    },
    userName: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    topCircleBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    topCircleDot: {
      position: 'absolute',
      top: 10,
      right: 10,
      width: theme.sizes.dotMd,
      height: theme.sizes.dotMd,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.bgSurface,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
