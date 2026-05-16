import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Shadow } from '@/constants/theme';
import { useWishlists } from '@/features/guest/listings/hooks/useWishlists';
import { useFavorites } from '@/features/guest/listings/hooks/useFavorites';
import { ImageViewModal } from '@/features/guest/listings/components/ImageViewModal';
import type { Listing } from '@/features/guest/listings/types';

const BLURHASH =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';
const FALLBACK =
  'https://images.unsplash.com/photo-1560347876-aeef00ee58a4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';

function WishlistCard({
  listing,
  index,
  onToggleSave,
}: {
  listing: Listing;
  index: number;
  onToggleSave: () => void;
}) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const images = listing.photos?.map((p) => p.url).filter(Boolean) ?? [];
  const primaryImage = images[0] ?? FALLBACK;
  const allImages = images.length > 0 ? images : [FALLBACK];
  const rating = listing.rating ?? 0;

  return (
    <>
      <Animated.View
        entering={FadeInDown.delay(index * 70).springify().damping(18)}
        style={styles.card}
      >
        {/* Image */}
        <Pressable onPress={() => setGalleryOpen(true)} style={styles.imageWrap}>
          <Image
            source={{ uri: primaryImage }}
            style={styles.cardImage}
            placeholder={BLURHASH}
            contentFit="cover"
            transition={400}
          />
          {/* Photo count */}
          {allImages.length > 1 && (
            <View style={styles.photoPill}>
              <Ionicons name="images-outline" size={11} color="#fff" />
              <Text style={styles.photoPillText}>{allImages.length}</Text>
            </View>
          )}
          {/* Price badge */}
          <View style={styles.priceBadge}>
            <Text style={styles.priceText}>${listing.pricePerNight}</Text>
            <Text style={styles.priceNight}>/night</Text>
          </View>
          {/* Remove heart */}
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={onToggleSave}
            hitSlop={8}
            activeOpacity={0.8}
          >
            <Ionicons name="heart" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </Pressable>

        {/* Info */}
        <Link href={`/listing/${listing.id}`} asChild>
          <TouchableOpacity style={styles.info} activeOpacity={0.85}>
            <View style={styles.metaRow}>
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>
                  {listing.type.charAt(0) + listing.type.slice(1).toLowerCase()}
                </Text>
              </View>
              {rating > 0 && (
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={12} color={Colors.primary} />
                  <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
                  {listing.reviews > 0 && (
                    <Text style={styles.reviewCount}>({listing.reviews})</Text>
                  )}
                </View>
              )}
            </View>

            <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>{listing.location}</Text>
            </View>

            <View style={styles.specsRow}>
              {listing.guests > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="people-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.guests} guests</Text>
                </View>
              )}
              {listing.beds != null && listing.beds > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="bed-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.beds} beds</Text>
                </View>
              )}
              {listing.baths != null && listing.baths > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="water-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.baths} baths</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </Link>
      </Animated.View>

      <ImageViewModal
        images={allImages}
        initialIndex={0}
        visible={galleryOpen}
        onClose={() => setGalleryOpen(false)}
      />
    </>
  );
}

export default function WishlistsScreen() {
  const { data: wishlists = [], isLoading, error, refetch } = useWishlists();
  const favorites = useFavorites();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item, index }: { item: Listing; index: number }) => (
      <WishlistCard
        listing={item}
        index={index}
        onToggleSave={() => favorites.toggle(item.id, item.title)}
      />
    ),
    [favorites],
  );

  const renderHeader = () => (
    <View style={styles.pageHeader}>
      <Text style={styles.pageTitle}>Wishlists</Text>
      {wishlists.length > 0 && (
        <View style={styles.countChip}>
          <Text style={styles.countText}>{wishlists.length} saved</Text>
        </View>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textSecondary} />
        <Text style={styles.errorText}>Couldn't load wishlists</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FlatList
        data={wishlists}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="heart-outline" size={44} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No saved places yet</Text>
            <Text style={styles.emptySub}>
              Tap the ♡ heart on any listing to save it here for later.
            </Text>
            <Link href="/(guest)/search" asChild>
              <TouchableOpacity style={styles.exploreBtn}>
                <Ionicons name="search-outline" size={16} color="#fff" />
                <Text style={styles.exploreBtnText}>Browse listings</Text>
              </TouchableOpacity>
            </Link>
          </View>
        }
        contentContainerStyle={[
          styles.listContent,
          wishlists.length === 0 && { flex: 1 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  listContent: {
    paddingBottom: 100,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  countChip: {
    backgroundColor: '#FFF1F3',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#FFCDD4',
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEE8E6',
    ...Shadow.md,
  },
  imageWrap: {
    height: 200,
    backgroundColor: Colors.surface,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  photoPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  photoPillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  priceBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  priceText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  priceNight: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  info: {
    padding: 14,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  typeBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  reviewCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  specsRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  spec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  // Empty
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  errorText: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingVertical: 48,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF1F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  exploreBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
