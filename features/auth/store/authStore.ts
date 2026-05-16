import { create } from 'zustand';
import { secureStorage } from '@/lib/secureStorage';

export type UserRole = 'GUEST' | 'HOST' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Actions
  setAuth: (user: AuthUser, accessToken: string, refreshToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  setLoading: (loading: boolean) => void;
  setUser: (user: AuthUser) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: async (user, accessToken, refreshToken) => {
    await secureStorage.saveTokens(accessToken, refreshToken ?? '');
    set({ user, accessToken, isAuthenticated: true, isLoading: false });
  },

  logout: async () => {
    await secureStorage.clearTokens();
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
  },

  setLoading: (isLoading) => set({ isLoading }),

  setUser: (user) => set({ user }),
}));
