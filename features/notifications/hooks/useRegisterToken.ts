import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import api from '@/lib/api';
import * as SecureStore from 'expo-secure-store';
import { AxiosError } from 'axios';

/**
 * Request notification permissions.
 *
 * - If already granted → returns true immediately.
 * - If denied (iOS: after first dismiss) → opens Settings and returns false.
 * - If undetermined → shows the system prompt.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();

  if (existing === 'granted') return true;

  if (existing === 'denied') {
    // Implement a 7-day cooldown before redirecting to Settings again
    const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    try {
      const lastPrompt = await SecureStore.getItemAsync('last_notification_settings_prompt');
      if (!lastPrompt || now - parseInt(lastPrompt, 10) > COOLDOWN_MS) {
        await SecureStore.setItemAsync('last_notification_settings_prompt', now.toString());

        // Use Alert to politely ask before sending to Settings? 
        // For now, we'll just open it directly as per the previous logic
        const { Linking } = await import('react-native');
        await Linking.openSettings();
      }
    } catch (err) {
      console.warn('[requestNotificationPermission] Cooldown check failed', err);
    }
    return false;
  }

  // 'undetermined' — show the system prompt
  // But before we show it, show an explanation modal/alert
  const userAgreed = await new Promise<boolean>((resolve) => {
    import('react-native').then(({ Alert }) => {
      Alert.alert(
        "Turn on notifications?",
        "We need notification permissions to send you updates about your bookings and messages.",
        [
          { text: "Not Now", style: "cancel", onPress: () => resolve(false) },
          { text: "Allow", style: "default", onPress: () => resolve(true) }
        ]
      );
    });
  });

  if (!userAgreed) {
    return false;
  }

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return status === 'granted';
}

/**
 * Register the device's Expo push token with the backend.
 *
 * Silently no-ops on simulators (Expo push tokens are not available there).
 * Returns the token string or null if not available.
 */
export async function registerPushToken(): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn('[Notifications] Push tokens not available on simulator — skipping.');
    return null;
  }

  try {
    // Ensure we have the project ID
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.expoConfig?.extra?.projectId;

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;

    // Send to backend — store against the logged-in user
    await api.post('/users/push-token', {
      token,
      platform: Platform.OS,
      deviceName: Device.deviceName ?? 'Unknown device',
    });
    console.log("Token registered successfully", token);

    return token;
  } catch (err) {
    if (err instanceof AxiosError) {
      console.warn('[Notifications] Failed to register push token:', err.response?.data?.message);
    } else {
      console.warn('[Notifications] Failed to register push token:', err);
    }
    return null;
  }
}

/**
 * Refresh a push token — swap old for new on the backend.
 */
export async function refreshPushToken(
  oldToken: string,
  newToken: string
): Promise<void> {
  if (!Device.isDevice) return;

  try {
    await api.put('/users/push-token', {
      oldToken,
      newToken,
      platform: Platform.OS,
      deviceName: Device.deviceName ?? 'Unknown device',
    });
  } catch (err) {
    console.warn('[Notifications] Failed to refresh push token:', err);
  }
}

/**
 * Remove a push token from the backend (e.g. on logout).
 */
export async function removePushToken(token: string): Promise<void> {
  try {
    await api.delete('/users/push-token', { data: { token } });
  } catch (err) {
    console.warn('[Notifications] Failed to remove push token:', err);
  }
}
