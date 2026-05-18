import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { FeaturedListing } from '@/features/guest/home/types';
import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { useFavorites } from '@/features/guest/listings/hooks/useFavorites';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1560347876-aeef00ee58a4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

type Props = {
  listing: FeaturedListing;
  isSeeAll?: boolean;
};

export function HomeListingCard({ listing, isSeeAll }: Props) {
  const { toggle, isSaved } = useFavorites();

  if (isSeeAll) {
    return (
      <Link href="/(guest)" asChild>
        <TouchableOpacity
          className="w-40 h-60 items-center justify-center border border-border rounded-2xl bg-white shadow-sm ml-4"
          activeOpacity={0.8}
        >
          <Text className="font-semibold text-lg text-textPrimary">See all</Text>
        </TouchableOpacity>
      </Link>
    );
  }

  const imageUrl = listing.photos?.[0]?.url ?? FALLBACK_IMAGE;

  return (
    <Link href={`/listing/${listing.id}`} asChild>
      <TouchableOpacity className="w-[260px] ml-4" activeOpacity={0.9}>
        <View className="relative w-full aspect-[4/3] rounded-lg overflow-hidden mb-3 bg-surface">
          <Image
            source={{ uri: imageUrl }}
            style={{ width: '100%', height: '100%' }}
            placeholder={blurhash}
            contentFit="cover"
          />
          {listing.guestFavorite && (
            <View className="absolute top-3 left-3 bg-white px-2 py-1 rounded-full shadow-sm">
              <Text className="text-xs font-semibold text-textPrimary">Guest favorite</Text>
            </View>
          )}
          <TouchableOpacity
            className="absolute top-3 right-3 p-1.5 bg-white/80 backdrop-blur-sm rounded-full"
            onPress={() => toggle(listing.id, listing.title)}
          >
            <Ionicons
              name={isSaved(listing.id) ? "heart" : "heart-outline"}
              size={24}
              color={isSaved(listing.id) ? Colors.error : "white"}
            />
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-between items-start mb-0.5">
          <Text className="font-medium text-base text-textPrimary flex-1 mr-2" numberOfLines={1}>
            {listing.title}
          </Text>
          {listing.rating !== null && (
            <View className="flex-row items-center gap-1">
              <Ionicons name="star" size={12} color={Colors.textPrimary} />
              <Text className="text-sm font-medium text-textPrimary">
                {listing.rating.toFixed(2)}
              </Text>
            </View>
          )}
        </View>

        <Text className="text-sm text-textSecondary mb-1" numberOfLines={1}>
          {listing.location}
        </Text>

        <Text className="text-[15px] text-textPrimary">
          <Text className="font-semibold">${listing.pricePerNight}</Text>
          <Text className="text-textSecondary"> / night</Text>
        </Text>
      </TouchableOpacity>
    </Link>
  );
}
