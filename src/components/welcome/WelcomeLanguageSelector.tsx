import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { usePreferencesStore } from '@/store/preferences';
import { fontFamilies, welcomeTokens as tokens } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { useWelcomeReducedMotion } from './WelcomeMotion';

const options = [
  { code: 'si', label: 'සිංහල', styleKey: 'labelSi' },
  { code: 'ta', label: 'தமிழ்', styleKey: 'labelTa' },
  { code: 'en', label: 'EN', styleKey: 'labelEn' },
] as const;

export function WelcomeLanguageSelector() {
  const language = usePreferencesStore((state) => state.selectedLanguage);
  const setLanguage = usePreferencesStore((state) => state.setSelectedLanguage);
  const { welcome } = useStrings();
  const reduced = useWelcomeReducedMotion();
  const [focused, setFocused] = useState<string | null>(null);
  const index = options.findIndex((option) => option.code === language);
  const [position] = useState(() => new Animated.Value(index * tokens.segmentWidth));
  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: index * tokens.segmentWidth,
      duration: reduced ? 0 : 180,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [index, position, reduced]);
  const indicatorStyle = useMemo(() => ({ transform: [{ translateX: position }] }), [position]);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={welcome.languageLabel}
      style={styles.control}
    >
      <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} />
      {options.map((option) => (
        <Pressable
          key={option.code}
          accessibilityRole="radio"
          accessibilityLabel={option.label}
          accessibilityLanguage={option.code === 'en' ? 'en' : `${option.code}-LK`}
          accessibilityState={{ checked: language === option.code }}
          onFocus={() => setFocused(option.code)}
          onBlur={() => setFocused(null)}
          onPress={() => {
            if (language !== option.code) {
              haptics.selection();
              setLanguage(option.code);
            }
          }}
          style={[styles.option, focused === option.code && styles.focused]}
        >
          <Text
            style={[
              styles.label,
              option.styleKey === 'labelSi'
                ? styles.labelSi
                : option.styleKey === 'labelTa'
                  ? styles.labelTa
                  : styles.labelEn,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  control: {
    flexDirection: 'row',
    alignSelf: 'center',
    padding: 4,
    borderWidth: 1,
    borderColor: tokens.border,
    borderRadius: 28,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
    width: tokens.segmentWidth,
    backgroundColor: tokens.selected,
    borderRadius: 23,
  },
  option: {
    width: tokens.segmentWidth,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 23,
    borderWidth: 2,
    borderColor: tokens.transparent,
  },
  focused: { borderColor: tokens.focus },
  label: { fontSize: 13, lineHeight: 24, color: tokens.white },
  labelSi: { fontFamily: fontFamilies.sinhalaMedium },
  labelTa: { fontFamily: fontFamilies.tamilMedium },
  labelEn: { fontFamily: fontFamilies.bodyMedium },
});
