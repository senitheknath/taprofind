import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Triggers subtle, platform-safe haptic feedback. Silently no-ops on web or unsupported devices.
 */
export const haptics = {
  selection(): void {
    if (Platform.OS === 'web') return;
    void Haptics.selectionAsync().catch(() => undefined);
  },
  light(): void {
    if (Platform.OS === 'web') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  medium(): void {
    if (Platform.OS === 'web') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
  },
  success(): void {
    if (Platform.OS === 'web') return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  },
  error(): void {
    if (Platform.OS === 'web') return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  },
};
