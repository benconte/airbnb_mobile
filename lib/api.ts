import axios, { create } from 'axios';
import { secureStorage } from './secureStorage';
import { Platform } from 'react-native';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:3333'
    : 'http://localhost:3333');

const api = create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await secureStorage.getAccessToken();

  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (err) => {
    const originalRequest = err.config as any;

    if (!originalRequest) {
      return Promise.reject(err);
    }

    if (
      err.response?.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken =
          await secureStorage.getRefreshToken();
        console.log('Refresh token:', refreshToken);

        // Guard against missing or empty refresh token
        if (!refreshToken || refreshToken.trim() === '') {
          return Promise.reject(err);
        }

        const { data } = await axios.post(
          `${BASE_URL}/api/v1/auth/refresh`,
          { refreshToken }
        );

        await secureStorage.saveTokens(
          data.accessToken,
          refreshToken
        );

        originalRequest.headers =
          originalRequest.headers ?? {};

        originalRequest.headers.Authorization =
          `Bearer ${data.accessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        await secureStorage.clearTokens();

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(err);
  }
);

export default api;
