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

SplashScreen.preventAutoHideAsync();

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isLoading, setAuth, setLoading, user } = useAuthStore();

  useEffect(() => {
    (async () => {
      try {
        const token = await secureStorage.getAccessToken();
        if (token) {
          const { data } = await api.get('/users/me');
          await setAuth(data, token, (await secureStorage.getRefreshToken()) ?? '');
        } else {
          setLoading(false);
        }
      } catch {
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

