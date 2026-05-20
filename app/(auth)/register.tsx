import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/features/auth/store/authStore';
import api from '@/lib/api';
import { Colors } from '@/constants/theme';
import { requestNotificationPermission, registerPushToken } from '@/features/notifications';

const schema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    username: z.string().min(1, 'Username is required'),
    phone: z.string().min(1, 'Phone number is required'),
    email: z.email('Enter a valid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    role: z.enum(['GUEST', 'HOST']),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterScreen() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      username: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'GUEST',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      // Step 1: Register the user (returns only the user object — no tokens)
      await api.post('/auth/register', {
        name: data.name,
        username: data.username,
        phone: data.phone,
        email: data.email,
        password: data.password,
        role: data.role,
      });

      // Step 2: Auto-login to obtain both access token and refresh token
      const loginRes = await api.post('/auth/login', {
        email: data.email,
        password: data.password,
      });
      const { user, token, refreshToken } = loginRes.data;
      await setAuth(user, token, refreshToken);

      // Ask for notification permission and register token if granted
      const hasPermission = await requestNotificationPermission();
      if (hasPermission) {
        await registerPushToken();
      }

      const dest = user.role === 'HOST' ? '/(host)/' : '/(guest)/';
      router.replace(dest as any);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Registration failed. Please try again.';
      console.log(msg);
      Alert.alert('Sign up failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 pt-16 pb-8">
          {/* Header */}
          <View className="mb-8 items-center">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-primary">
              <Ionicons name="home" size={28} color="white" />
            </View>
            <Text className="text-3xl font-bold text-text-primary">
              Create account
            </Text>
            <Text className="mt-1.5 text-base text-text-secondary">
              Join our community today
            </Text>
          </View>

          {/* Role selector */}
          <Text className="mb-2 text-sm font-medium text-text-primary">
            I want to…
          </Text>
          <View className="mb-5 flex-row gap-3">
            {(['GUEST', 'HOST'] as const).map((role) => {
              const active = selectedRole === role;
              return (
                <TouchableOpacity
                  key={role}
                  onPress={() => setValue('role', role)}
                  className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-3.5 ${active
                    ? 'border-primary bg-primary/5'
                    : 'border-border-light bg-white'
                    }`}
                >
                  <Ionicons
                    name={role === 'GUEST' ? 'search-outline' : 'home-outline'}
                    size={18}
                    color={active ? Colors.primary : Colors.textSecondary}
                  />
                  <Text
                    className={`text-sm font-semibold ${active ? 'text-primary' : 'text-text-secondary'
                      }`}
                  >
                    {role === 'GUEST' ? 'Travel' : 'Host'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Form */}
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Full Name"
                placeholder="Jane Doe"
                autoCapitalize="words"
                autoComplete="name"
                leftIcon="person-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="username"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Username"
                placeholder="janedoe"
                autoCapitalize="none"
                autoCorrect={false}
                leftIcon="at-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.username?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Phone Number"
                placeholder="+1 234 567 8900"
                keyboardType="phone-pad"
                autoComplete="tel"
                leftIcon="call-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.phone?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoComplete="email"
                leftIcon="mail-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password"
                placeholder="At least 8 characters"
                secureTextEntry
                autoComplete="new-password"
                leftIcon="lock-closed-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Confirm Password"
                placeholder="Repeat your password"
                secureTextEntry
                autoComplete="new-password"
                leftIcon="lock-closed-outline"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.confirmPassword?.message}
              />
            )}
          />

          <Button
            title="Create Account"
            onPress={handleSubmit(onSubmit)}
            loading={loading}
            fullWidth
            size="lg"
            className="mt-2"
          />

          {/* Login link */}
          <View className="mt-6 flex-row items-center justify-center gap-1">
            <Text className="text-sm text-text-secondary">
              Already have an account?
            </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-sm font-semibold text-primary">
                Sign in
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
