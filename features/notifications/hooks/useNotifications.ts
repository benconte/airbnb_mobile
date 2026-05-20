import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { createNotificationChannels } from '../utils/channels';
import { registerPushToken, refreshPushToken } from './useRegisterToken';
import { handleNotificationTap } from '../utils/handleNotificationTap';
import { NotificationData, InAppBannerState, NotificationChannel } from '../types';

// ─── Foreground handler — set OUTSIDE the hook, once at module level ──────────
// This determines how notifications behave when the app is open.

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const channelId = (notification.request.content.data?.channelId ??
      'bookings') as NotificationChannel;

    let isSuppressed = false;
    try {
      const prefsStr = await SecureStore.getItemAsync('notification_preferences');
      if (prefsStr) {
        const prefs = JSON.parse(prefsStr);
        if (prefs[channelId] === false) {
          isSuppressed = true;
        }
      }
    } catch { }

    if (isSuppressed) {
      return {
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false,
      };
    }

    const isPromo = channelId === 'promotions';

    return {
      shouldShowAlert: !isPromo,
      shouldPlaySound: !isPromo,
      shouldSetBadge: true,
      shouldShowBanner: !isPromo,
      shouldShowList: true,
    };
  },
});

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface UseNotificationsReturn {
  token: string | null;
  banner: InAppBannerState;
  dismissBanner: () => void;
}

const EMPTY_BANNER: InAppBannerState = {
  visible: false,
  title: '',
  body: '',
  data: { screen: 'Home' },
  channelId: 'bookings',
};

/**
 * `useNotifications` — the single hook that owns all notification logic.
 *
 * Call it ONCE in the root layout. It:
 *  1. Creates Android channels
 *  2. Requests permissions and registers the push token
 *  3. Handles cold-launch taps
 *  4. Listens for foreground notifications (shows InAppBanner)
 *  5. Listens for notification taps
 *  6. Clears badge on app foreground
 *  7. Handles token refresh
 */
export function useNotifications(): UseNotificationsReturn {
  const [token, setToken] = useState<string | null>(null);
  const [banner, setBanner] = useState<InAppBannerState>(EMPTY_BANNER);

  const receivedSub = useRef<Notifications.Subscription>(null!);
  const responseSub = useRef<Notifications.Subscription>(null!);
  const tokenSub = useRef<Notifications.Subscription>(null!);

  useEffect(() => {
    // ── 1. Android channels ───────────────────────────────────────────────
    createNotificationChannels().catch((err) =>
      console.warn('[Notifications] Failed to create channels:', err)
    );

    // ── 2. Permission + token registration ──────────────────────────────
    registerPushToken().then((t) => {
      if (t) setToken(t);
    });

    // ── 3. Cold launch — app opened by tapping a notification ────────────
    const response = Notifications.getLastNotificationResponse();
    if (response) {
      handleNotificationTap(
        response.notification.request.content.data as unknown as NotificationData
      );
    }

    // ── 4. Foreground notification received ──────────────────────────────
    receivedSub.current = Notifications.addNotificationReceivedListener(
      async (notification) => {
        const content = notification.request.content;
        const data = content.data as unknown as NotificationData;
        const channelId = (data?.channelId ?? 'bookings') as NotificationChannel;

        let isSuppressed = false;
        try {
          const prefsStr = await SecureStore.getItemAsync('notification_preferences');
          if (prefsStr) {
            const prefs = JSON.parse(prefsStr);
            if (prefs[channelId] === false) {
              isSuppressed = true;
            }
          }
        } catch { }

        if (isSuppressed) return;

        // Show our custom in-app banner
        setBanner({
          visible: true,
          title: content.title ?? '',
          body: content.body ?? '',
          data,
          channelId,
        });
      }
    );

    // ── 5. User tapped a notification ────────────────────────────────────
    responseSub.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationTap(
          response.notification.request.content.data as unknown as NotificationData
        );
      }
    );

    // ── 6. Clear badge when app comes to foreground ──────────────────────
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        Notifications.setBadgeCountAsync(0).catch(() => { });
      }
    });

    // ── 7. Token refresh ─────────────────────────────────────────────────
    tokenSub.current = Notifications.addPushTokenListener(async (event) => {
      const newToken = event.data;
      if (token && newToken !== token) {
        await refreshPushToken(token, newToken).catch((err) =>
          console.warn('[Notifications] Token refresh failed:', err)
        );
      }
      setToken(newToken);
    });

    return () => {
      receivedSub.current?.remove();
      responseSub.current?.remove();
      tokenSub.current?.remove();
      appStateSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissBanner = () => setBanner(EMPTY_BANNER);

  return { token, banner, dismissBanner };
}
