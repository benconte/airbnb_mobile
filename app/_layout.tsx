import '../global.css';

import React, { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/features/auth/store/authStore';
import { secureStorage } from '@/lib/secureStorage';
import api from '@/lib/api';
import { StatusBar } from 'react-native';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { InAppBanner } from '@/features/notifications/components/InAppBanner';
import { AxiosError } from 'axios';

SplashScreen.preventAutoHideAsync();

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isLoading, restoreAuth, setLoading, user } = useAuthStore();

  useEffect(() => {
    (async () => {
      try {
        let accessToken = await secureStorage.getAccessToken();

        console.log('[AuthGate] Stored access token:', accessToken ? 'present' : 'missing');

        // No access token — try a silent refresh before giving up
        if (!accessToken) {
          const refreshToken = await secureStorage.getRefreshToken();
          console.log('[AuthGate] Stored refresh token:', refreshToken ? 'present' : 'missing');

          if (refreshToken) {
            console.log('[AuthGate] Attempting silent token refresh...');
            const { data: refreshData } = await api.post('/auth/refresh', { refreshToken });
            accessToken = refreshData.accessToken as string;
            // Persist the new access token (refresh token stays the same)
            await secureStorage.saveTokens(accessToken);
            console.log('[AuthGate] Silent refresh succeeded.');
          } else {
            // No tokens at all — send to login
            setLoading(false);
            return;
          }
        }

        // We now have a valid (or freshly-refreshed) access token
        const { data } = await api.get('/auth/me');
        // Use restoreAuth — only hydrates in-memory state, does NOT overwrite SecureStore
        restoreAuth(data, accessToken!);
      } catch (err) {
        if (err instanceof AxiosError) {
          console.log('[AuthGate] Auth error:', err.response?.data);
        }
        console.warn('[AuthGate] Session restore failed:', err);
        await secureStorage.clearTokens();
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inHostGroup = segments[0] === '(host)';

    if (!isAuthenticated && inHostGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      const dest = user?.role === 'HOST' ? '/(host)/' : '/(guest)/';
      router.replace(dest as any);
    }
  }, [isAuthenticated, isLoading, segments, user]);

  return <Slot />;
}

// ─── Notification shell ───────────────────────────────────────────────────────

function NotificationShell({ children }: { children: React.ReactNode }) {
  const { banner, dismissBanner } = useNotifications();

  return (
    <>
      {children}
      <InAppBanner {...banner} onDismiss={dismissBanner} />
    </>
  );
}

// ─── Root layout ──────────────────────────────────────────────────────────────

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <BottomSheetModalProvider>
            <StatusBar
              translucent
              backgroundColor="transparent"
              barStyle="dark-content"
            />
            <NotificationShell>
              <AuthGate />
            </NotificationShell>
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

