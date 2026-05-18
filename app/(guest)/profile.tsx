import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/features/auth/store/authStore';
import { Colors } from '@/constants/theme';

const MENU_ITEMS = [
  { icon: 'person-outline' as const, label: 'Edit profile' },
  { icon: 'notifications-outline' as const, label: 'Notifications' },
  { icon: 'shield-checkmark-outline' as const, label: 'Privacy & sharing' },
  { icon: 'card-outline' as const, label: 'Payments & payouts' },
  { icon: 'help-circle-outline' as const, label: 'Help Center' },
];

export default function GuestProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.surface }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="px-4 pt-6 pb-4">
          <Text className="text-2xl font-bold text-primary">Profile</Text>
        </View>

        {/* User card */}
        <Card elevated className="mx-4 mb-4">
          <View className="flex-row items-center gap-4">
            <Avatar uri={user?.avatar} name={user?.name} size="lg" />
            <View className="flex-1">
              <Text className="text-lg font-bold text-text-primary">
                {user?.name ?? 'Guest'}
              </Text>
              <Text className="text-sm text-text-secondary">{user?.email}</Text>
              <View className="mt-1.5 flex-row items-center gap-1">
                <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
                <Text className="text-xs text-success font-medium">Verified</Text>
              </View>
            </View>
            <TouchableOpacity className="rounded-full border border-border-light p-2">
              <Ionicons name="create-outline" size={18} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </Card>

        {user?.role === "HOST" && (
          < TouchableOpacity
            className="mx-4 mb-4 flex-row items-center justify-between rounded-2xl border border-primary bg-primary/5 px-4 py-4"
            onPress={() => router.replace('/(host)/' as any)}
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name="home-outline" size={22} color={Colors.primary} />
              <Text className="text-sm font-semibold text-primary">
                Switch to hosting
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
          </TouchableOpacity>
        )}
        {/* Menu */}
        <Card padded={false} className="mx-4 mb-4 overflow-hidden">
          {MENU_ITEMS.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              className={`flex-row items-center gap-4 px-4 py-4 ${i < MENU_ITEMS.length - 1 ? 'border-b border-divider' : ''
                }`}
            >
              <Ionicons name={item.icon} size={20} color={Colors.textSecondary} />
              <Text className="flex-1 text-sm font-medium text-text-primary">
                {item.label}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Card>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          className="mx-4 mb-10 flex-row items-center gap-3 rounded-2xl border border-border-light bg-white px-4 py-4"
        >
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text className="text-sm font-semibold text-error">Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView >
  );
}
