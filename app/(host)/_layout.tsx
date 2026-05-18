import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Platform, View, TouchableOpacity } from 'react-native';
import { Colors } from '@/constants/theme';
import { HapticTab } from '@/components/haptic-tab';
import { HostHeader } from '@/components/HostHeader';

export default function HostTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        header: () => <HostHeader />,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.tabIconDefault,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          height: Platform.OS === 'ios' ? 88 : 64,
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: 11,
          marginTop: 2,
        },
      }}
    >
      {/* ── Dashboard ── */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="dashboard" size={size} color={color} />
          ),
        }}
      />

      {/* ── Analytics ── */}
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart-outline" size={size} color={color} />
          ),
        }}
      />

      {/* ── AI Assistant (centre floating button) ── */}
      <Tabs.Screen
        name="ai-assistant"
        options={{
          title: '',
          headerShown: false,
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

      {/* ── Listings ── */}
      <Tabs.Screen
        name="listings"
        options={{
          title: 'Listings',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />

      {/* ── Bookings ── */}
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Bookings',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />

      {/* ── Hidden screens accessible via header drawer ── */}
      <Tabs.Screen
        name="add-listing"
        options={{
          title: 'Add Listing',
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', href: null }}
      />
      <Tabs.Screen
        name="disputes"
        options={{ title: 'Disputes', href: null }}
      />
      <Tabs.Screen
        name="edit-listing"
        options={{ title: 'Edit Listing', href: null, headerShown: false }}
      />
    </Tabs>
  );
}
