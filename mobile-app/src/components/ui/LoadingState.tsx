import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';

export function LoadingState({ label }: { label?: string }) {
  const theme = useTheme();
  const strings = useStrings();
  const message = label ?? strings.common.loading;
  return (
    <View style={styles.row} accessible accessibilityRole="progressbar" accessibilityLabel={message}>
      <ActivityIndicator color={theme.colors.actionPrimary} />
      <Text style={{ ...theme.typography.body, color: theme.colors.textSecondary }}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
