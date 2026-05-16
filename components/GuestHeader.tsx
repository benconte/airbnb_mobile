import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { SafeAreaView } from "react-native-safe-area-context";

export function GuestHeader() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-2 border-b border-border bg-background">
        {/* Left: Burger Menu */}
        <TouchableOpacity
          className="p-2 -ml-2 rounded-full active:bg-surface"
          onPress={() => {
            console.log('Open drawer');
          }}
        >
          <Ionicons name="menu" size={28} color={Colors.textPrimary} />
        </TouchableOpacity>

        {/* Right: Search & Notifications */}
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            className="p-2 rounded-full active:bg-surface"
            onPress={() => {
              router.push('/(guest)/search');
            }}
          >
            <Ionicons name="search" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            className="p-2 rounded-full active:bg-surface relative"
            onPress={() => {
              console.log('Open notifications');
            }}
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.textPrimary} />
            {/* Notification Badge Indicator */}
            <View className="absolute top-2 right-2 w-2.5 h-2.5 bg-primary rounded-full border-2 border-background" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
