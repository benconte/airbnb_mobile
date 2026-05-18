import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { Colors } from '@/constants/theme';
import { HapticTab } from '@/components/haptic-tab';
import { View, TouchableOpacity } from 'react-native';
import { GuestHeader } from '@/components/GuestHeader';
import { useAuthStore } from '@/features/auth/store/authStore';

type IoniconName = keyof typeof Ionicons.glyphMap;

export default function GuestTabLayout() {
  const { user } = useAuthStore();
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        header: () => <GuestHeader />,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.tabIconDefault,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          // paddingTop: 8,
          height: Platform.OS === 'ios' ? 88 : 64,
        },
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: 11,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="wishlists"
        options={{
          title: 'Wishlists',
          href: user ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="heart-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai-assistant"
        options={{
          title: '',
          headerShown: false, // AI screen manages its own header
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <View className="items-center justify-center -mt-6 z-10">
              <TouchableOpacity
                className="w-14 h-14 bg-primary rounded-full items-center justify-center shadow-lg border-4 border-background"
                activeOpacity={0.8}
                onPress={props.onPress}
              >
                <Ionicons name="sparkles" size={24} color="white" />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: 'Trips',
          href: user ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          href: user ? undefined : null,
          tabBarIcon: ({ color, size }) => user ? (
            <Ionicons name="person-outline" size={size} color={color} />
          ) : (
            <Ionicons name="log-in-outline" size={size} color={color} />
          ),
        }}
      />
      {/* Search screen — full-screen, manages its own header/safe area */}
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          href: !user ? undefined : null, // hide from tab bar
          headerShown: false, // search screen has its own sticky header
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="disputes"
        options={{
          title: 'Disputes',
          href: null, // accessible via drawer
        }}
      />
    </Tabs>
  );
}
