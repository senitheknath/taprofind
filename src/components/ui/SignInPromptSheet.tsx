import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';

export interface SignInPromptSheetProps {
  visible: boolean;
  message: string;
  onClose: () => void;
}

/**
 * Contextual sign-in prompt shown only when a guest triggers an account-required action
 * (such as saving a guide or submitting feedback).
 */
export function SignInPromptSheet({ visible, message, onClose }: SignInPromptSheetProps) {
  const t = useStrings();
  const theme = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <BottomSheet visible={visible} title={t.auth.signInRequiredTitle} onClose={onClose}>
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Icon name="User" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
        </View>
        <Text style={styles.message}>{message}</Text>
      </View>
      <View style={styles.actions}>
        <Button
          label={t.auth.googleButton}
          iconName="User"
          pill
          onPress={() => {
            onClose();
            router.push('/(onboarding)/welcome');
          }}
        />
        <Button label={t.common.cancel} variant="secondary" pill onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    body: {
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    iconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    message: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    actions: {
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.xs,
    },
  });
  return styles;
}
