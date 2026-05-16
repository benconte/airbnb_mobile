import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { FeaturedListing } from '../types';
import { HomeListingCard } from './HomeListingCard';

type Props = {
  title: string;
  subtitle?: string;
  listings: FeaturedListing[];
  hasSeeAll?: boolean;
};

export function SectionCarousel({ title, subtitle, listings, hasSeeAll }: Props) {
  return (
    <View className="mb-10">
      <View className="px-4 mb-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-[22px] font-semibold text-textPrimary tracking-tight">
            {title}
          </Text>
          <TouchableOpacity className="p-1">
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {subtitle && (
          <Text className="text-sm text-textSecondary mt-1">{subtitle}</Text>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingRight: 16 }}
      >
        {listings.map((listing) => (
          <HomeListingCard key={listing.id} listing={listing} />
        ))}
        {hasSeeAll && listings.length > 0 && (
          <HomeListingCard listing={listings[0]} isSeeAll />
        )}
      </ScrollView>
    </View>
  );
}
