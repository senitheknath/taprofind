import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';
import { Icon } from './Icon';

export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  onPressFilter?: () => void;
  rightChipLabel?: string;
  onPressRightChip?: () => void;
  rightChipAccessibilityLabel?: string;
  accessibilityLabel?: string;
}

export type SearchFieldProps = SearchBarProps;

/**
 * Clean Apple-style search field with subtle grey fill (#EEF1F4), 16px radius,
 * thin-outline 20px search icon, and optional trailing filter or language pill.
 */
export const SearchBar = React.memo(function SearchBar({
  value = '',
  placeholder,
  onChangeText,
  onSubmit,
  onPressFilter,
  rightChipLabel,
  onPressRightChip,
  rightChipAccessibilityLabel,
  accessibilityLabel,
}: SearchBarProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const resolvedPlaceholder = placeholder ?? strings.header.searchPlaceholder;

  return (
    <View style={styles.container}>
      <View style={styles.searchIconWrapper}>
        <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
      </View>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={resolvedPlaceholder}
        placeholderTextColor={theme.colors.textMuted}
        keyboardAppearance={theme.mode}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={MAX_QUERY_LENGTH}
        maxFontSizeMultiplier={1.3}
        accessibilityLabel={accessibilityLabel ?? resolvedPlaceholder}
        style={styles.input}
      />

      {rightChipLabel && onPressRightChip ? (
        <Pressable
          onPress={() => {
            haptics.selection();
            onPressRightChip();
          }}
          accessibilityRole="button"
          accessibilityLabel={rightChipAccessibilityLabel ?? rightChipLabel}
          style={({ pressed }) => [styles.rightPillTouch, pressed && styles.pressed]}
        >
          <View style={styles.rightPill}>
            <Icon name="Globe" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
            <Text maxFontSizeMultiplier={1.2} style={styles.rightPillText}>
              {rightChipLabel}
            </Text>
          </View>
        </Pressable>
      ) : onPressFilter ? (
        <Pressable
          onPress={() => {
            haptics.selection();
            onPressFilter();
          }}
          accessibilityRole="button"
          accessibilityLabel={strings.header.filterA11y}
          style={({ pressed }) => [styles.actionIconButton, pressed && styles.pressed]}
        >
          <Icon name="Sliders" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
});

export const SearchField = SearchBar;

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgField,
      borderRadius: theme.radius.lg,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    searchIconWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    input: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      paddingVertical: theme.spacing.sm,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    actionIconButton: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
    },
    rightPillTouch: {
      minHeight: theme.spacing.tapMin,
      minWidth: theme.spacing.tapMin,
      justifyContent: 'center',
      paddingRight: theme.spacing.xs,
    },
    rightPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    rightPillText: {
      ...theme.typography.meta,
      color: theme.colors.textPrimary,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
