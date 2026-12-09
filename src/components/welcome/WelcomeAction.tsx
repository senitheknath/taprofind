import React, { useMemo, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { welcomeTokens as tokens } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { useWelcomeReducedMotion } from './WelcomeMotion';

export function WelcomeAction({
  label,
  onPress,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduced = useWelcomeReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const [focused, setFocused] = useState(false);
  const scaleStyle = useMemo(() => ({ transform: [{ scale }] }), [scale]);
  const animate = (value: number) => {
    Animated.timing(scale, {
      toValue: value,
      duration: reduced ? 0 : 150,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };
  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          animate(1);
        }}
        onPressIn={() => animate(reduced ? 1 : 0.98)}
        onPressOut={() => animate(1)}
        onPress={() => {
          haptics.light();
          onPress();
        }}
        style={[
          styles.button,
          secondary ? styles.secondary : styles.primary,
          focused && styles.focused,
        ]}
      >
        <Text style={[styles.label, secondary ? styles.secondaryLabel : styles.primaryLabel]}>
          {label}
        </Text>
        {!secondary ? (
          <ArrowRight accessible={false} size={20} strokeWidth={1.8} color={tokens.navy} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    button: {
      minHeight: 56,
      paddingVertical: 13,
      paddingHorizontal: 22,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: tokens.transparent,
      flexDirection: 'row',
      gap: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primary: { backgroundColor: tokens.white },
    secondary: { minHeight: 48, backgroundColor: tokens.deepBlue },
    focused: { borderColor: tokens.secondary },
    label: { ...theme.typography.bodyMedium, textAlign: 'center', flexShrink: 1 },
    primaryLabel: { color: tokens.navy },
    secondaryLabel: { color: tokens.secondary, textDecorationLine: 'underline' },
  });
  return styles;
}
