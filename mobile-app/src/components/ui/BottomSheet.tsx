import React, { useEffect, useMemo, type ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';
import { WEB_APP_MAX_WIDTH } from './WebViewportShell';

export interface BottomSheetProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const INITIAL_OFFSET = 320;

/**
 * Apple-style slide-up modal sheet with grabber handle, 28px top radius,
 * ink scrim (rgba(12,27,39,0.4)), and single floating elevation.
 */
export const BottomSheet = React.memo(function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: BottomSheetProps) {
  const theme = useTheme();
  const strings = useStrings();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const translateY = useSharedValue(INITIAL_OFFSET);
  const scrimOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        translateY.set(0);
        scrimOpacity.set(1);
      } else {
        translateY.set(withSpring(0, theme.motion.spring.sheet));
        scrimOpacity.set(withTiming(1, { duration: theme.motion.duration.normal, easing: EASE_OUT }));
      }
      return;
    }
    translateY.set(INITIAL_OFFSET);
    scrimOpacity.set(0);
  }, [visible, reducedMotion, translateY, scrimOpacity, theme.motion.duration.normal, theme.motion.spring.sheet]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: scrimOpacity.get(),
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Animated.View style={[styles.scrim, scrimStyle]}>
          <Pressable
            style={styles.scrimTouch}
            onPress={() => {
              haptics.selection();
              onClose();
            }}
            accessibilityRole="button"
            accessibilityLabel={strings.common.closeA11y}
          />
        </Animated.View>

        <Animated.View style={[styles.sheet, Platform.OS === 'web' && styles.sheetWeb, sheetStyle]}>
          <SafeAreaView edges={['bottom']} style={styles.safeArea}>
            <View style={styles.handleWrap}>
              <View style={styles.handle} />
            </View>

            {title ? (
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={strings.common.closeA11y}
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                >
                  <Icon name="Close" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.content}>{children}</View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    root: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.scrim,
    },
    scrimTouch: {
      flex: 1,
    },
    sheet: {
      backgroundColor: theme.colors.bgElevated,
      borderTopLeftRadius: theme.radius['2xl'],
      borderTopRightRadius: theme.radius['2xl'],
      ...theme.elevation.floating,
    },
    sheetWeb: {
      width: '100%',
      maxWidth: WEB_APP_MAX_WIDTH,
      alignSelf: 'center',
    },
    safeArea: {
      paddingBottom: theme.spacing.lg,
    },
    handleWrap: {
      alignItems: 'center',
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
    },
    handle: {
      width: theme.sizes.sheetHandleWidth,
      height: theme.sizes.sheetHandleHeight,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.borderStrong,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.md,
    },
    title: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    closeBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.sm,
      gap: theme.spacing.md,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
