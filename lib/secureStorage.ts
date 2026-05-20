import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  accessToken: 'access_token',
  refreshToken: 'refresh_token',
} as const;

export const secureStorage = {
  async getAccessToken(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? localStorage.getItem(KEYS.accessToken) : null;
    }
    return SecureStore.getItemAsync(KEYS.accessToken);
  },

  async getRefreshToken(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? localStorage.getItem(KEYS.refreshToken) : null;
    }
    return SecureStore.getItemAsync(KEYS.refreshToken);
  },

  async saveTokens(accessToken: string, refreshToken?: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        if (accessToken) localStorage.setItem(KEYS.accessToken, accessToken);
        if (refreshToken) localStorage.setItem(KEYS.refreshToken, refreshToken);
      }
      return;
    }
    const ops: Promise<void>[] = [];
    if (accessToken) {
      ops.push(SecureStore.setItemAsync(KEYS.accessToken, accessToken));
    }
    if (refreshToken) {
      ops.push(SecureStore.setItemAsync(KEYS.refreshToken, refreshToken));
    }
    await Promise.all(ops);
  },

  async clearTokens(): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(KEYS.accessToken);
        localStorage.removeItem(KEYS.refreshToken);
      }
      return;
    }
    await SecureStore.deleteItemAsync(KEYS.accessToken);
    await SecureStore.deleteItemAsync(KEYS.refreshToken);
  },
};
