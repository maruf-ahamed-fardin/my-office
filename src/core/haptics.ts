import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/* Subtle, consistent haptic feedback. No-ops on web. */

let enabled = true;
export function setHapticsEnabled(v: boolean) {
  enabled = v;
}

export function haptic(kind: 'tap' | 'select' | 'success' | 'warning' = 'tap') {
  if (!enabled || Platform.OS === 'web') return;
  try {
    if (kind === 'select') Haptics.selectionAsync();
    else if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // ignore
  }
}
