import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Share,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useListing } from '@/features/guest/listings/hooks/useListing';
import { useListingPricings } from '@/features/guest/listings/hooks/useListingPricings';
import { ImageGalleryModal } from '@/features/guest/listings/components/ImageGalleryModal';
import { BookingBottomSheet } from '@/features/guest/listings/components/BookingBottomSheet';
import { ReviewsSection } from '@/features/guest/listings/components/ReviewsSection';
import { useFavorites } from '@/features/guest/listings/hooks/useFavorites';
import { StatusBar } from 'react-native';
import { useAuthStore } from '@/features/auth/store/authStore';

const { width: SW } = Dimensions.get('window');
const HERO_H = SW * 0.72;
const PLACEHOLDER = 'https://images.unsplash.com/photo-1560347876-aeef00ee58a4?auto=format&fit=crop&w=800&q=80';
const BLUR = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

const AMENITY_ICONS: Record<string, any> = {
  wifi: 'wifi',
  pool: 'water',
  gym: 'fitness-center',
  parking: 'local-parking',
  kitchen: 'kitchen',
  tv: 'tv',
  ac: 'ac-unit',
  washer: 'local-laundry-service',
  garden: 'nature',
  jacuzzi: 'hot-tub',
  security: 'security',
};

function getAmenityIcon(amenity: string) {
  const key = amenity.toLowerCase().split(' ')[0];
  return AMENITY_ICONS[key] ?? 'check-circle';
}

function StarRow({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <View className="flex-row gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Ionicons
          key={s}
          name={s <= Math.round(rating) ? 'star' : 'star-outline'}
          size={size}
          color={s <= Math.round(rating) ? '#F59E0B' : '#D1D5DB'}
        />
      ))}
    </View>
  );
}

function InfoChip({ icon, label }: { icon: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5 bg-surface rounded-xl px-3 py-2 border border-border">
      <Ionicons name={icon as any} size={16} color={Colors.textSecondary} />
      <Text className="text-sm text-textSecondary font-medium">{label}</Text>
    </View>
  );
}

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const [galleryVisible, setGalleryVisible] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;

  const [isScrolled, setIsScrolled] = React.useState(false);
  React.useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      if (value > HERO_H - 100 && !isScrolled) setIsScrolled(true);
      if (value <= HERO_H - 100 && isScrolled) setIsScrolled(false);
    });
    return () => scrollY.removeListener(id);
  }, [isScrolled, scrollY]);

  const { data: listing, isLoading, error } = useListing(id ?? '');
  const { data: pricings = [] } = useListingPricings(id ?? '');
  const { toggle, isSaved } = useFavorites();
  const { user } = useAuthStore();
  const isOwnListing = listing?.host?.id === user?.id;

  // Fire-and-forget: track that this listing was viewed
  useEffect(() => {
    if (!id) return;
    import('@/lib/api').then(({ default: api }) => {
      api
        .post(`/listings/${id}/view`, {
          sessionId: `mobile-${Date.now()}`,
          source: 'app',
        })
        .catch(() => { }); // non-critical, swallow all errors
    });
  }, [id]);

  const images = listing?.photos?.map((p) => p.url) ?? [PLACEHOLDER];

  function openGallery(index: number) {
    setGalleryIndex(index);
    setGalleryVisible(true);
  }

  function handleShare() {
    Share.share({ message: `Check out ${listing?.title} on Airbnb!` });
  }

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text className="mt-4 text-textSecondary font-medium">Loading listing…</Text>
      </View>
    );
  }

  // ─── Error ────────────────────────────────────────────────────────────────
  if (error || !listing) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-8">
        <Ionicons name="alert-circle-outline" size={52} color={Colors.textMuted} />
        <Text className="text-xl font-bold text-textPrimary mt-4 mb-2 text-center">
          Listing not found
        </Text>
        <Text className="text-sm text-textSecondary text-center mb-6">
          This listing may have been removed or is unavailable.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-primary rounded-full px-6 py-3"
          activeOpacity={0.85}
        >
          <Text className="text-white font-bold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const rating = listing.rating ?? 0;
  const isSuperhost = rating >= 4.8;
  const hostSince = listing.host?.createdAt
    ? new Date(listing.host.createdAt).getFullYear()
    : null;

  return (
    <>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <Animated.ScrollView
        className="flex-1 bg-background"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        {/* ── Hero image strip ──────────────────────────────────────────────── */}
        <View style={{ height: HERO_H }} className="relative bg-surface">
          {/* Gradient overlay top */}
          <View style={styles.topGrad} pointerEvents="none" />
          <Image
            source={{ uri: images[currentImageIndex] ?? PLACEHOLDER }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            placeholder={BLUR}
            transition={400}
          />
          <TouchableOpacity
            activeOpacity={0.95}
            onPress={() => openGallery(currentImageIndex)}
            style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.1)' }]}
          />


          {/* Back + Share + Wishlist buttons */}
          <View style={[styles.topBtns, { top: insets.top + 10 }]} pointerEvents="box-none">
            <TouchableOpacity
              onPress={() => router.back()}
              className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
              activeOpacity={0.8}
            >
              <Ionicons name="chevron-back" size={22} color="white" />
            </TouchableOpacity>

            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={handleShare}
                className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={20} color="white" />
              </TouchableOpacity>
              {!isOwnListing && (
                <TouchableOpacity
                  onPress={() => listing && toggle(listing.id, listing.title)}
                  className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={listing && isSaved(listing.id) ? "heart" : "heart-outline"}
                    size={20}
                    color={listing && isSaved(listing.id) ? Colors.error : "white"}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Thumbnail strip at bottom of hero */}
          {images.length > 1 && (
            <View style={styles.thumbStrip}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {images.slice(0, 6).map((url, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={() => { setCurrentImageIndex(i); openGallery(i); }}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={{ uri: url }}
                      style={[
                        styles.thumb,
                        i === currentImageIndex && styles.thumbActive,
                      ]}
                      contentFit="cover"
                    />
                  </TouchableOpacity>
                ))}
                {images.length > 6 && (
                  <TouchableOpacity
                    onPress={() => openGallery(6)}
                    style={styles.moreThumb}
                    activeOpacity={0.85}
                  >
                    <Text className="text-white font-bold text-xs">+{images.length - 6}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          )}

          {/* Image counter pill */}
          <View style={styles.counterPill}>
            <Ionicons name="images-outline" size={13} color="white" />
            <Text className="text-white text-xs font-semibold ml-1">
              {currentImageIndex + 1}/{images.length}
            </Text>
          </View>
        </View>

        {/* ── Main content ───────────────────────────────────────────────────── */}
        <View className="px-4 pt-5">

          {/* Type badge + superhost */}
          <View className="flex-row items-center gap-2 mb-2">
            <View className="bg-primary/10 px-3 py-1 rounded-full">
              <Text className="text-primary text-xs font-bold capitalize">{listing.type}</Text>
            </View>
            {isSuperhost && (
              <View className="flex-row items-center gap-1 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                <Ionicons name="ribbon-outline" size={12} color="#D97706" />
                <Text className="text-amber-700 text-xs font-bold">Superhost</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text className="text-2xl font-bold text-textPrimary leading-tight mb-1">
            {listing.title}
          </Text>

          {/* Rating + location */}
          <View className="flex-row items-center gap-2 mb-4 flex-wrap">
            {rating > 0 && (
              <View className="flex-row items-center gap-1">
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text className="text-sm font-bold text-textPrimary">{rating.toFixed(2)}</Text>
                <Text className="text-sm text-textSecondary">({listing.reviews ?? 0})</Text>
              </View>
            )}
            <Text className="text-textMuted">·</Text>
            <Ionicons name="location-outline" size={14} color={Colors.textSecondary} />
            <Text className="text-sm text-textSecondary flex-1" numberOfLines={1}>
              {listing.location}
            </Text>
          </View>

          {/* Quick-info chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
            <View className="flex-row gap-2">
              <InfoChip icon="people-outline" label={`${listing.guests ?? 1} guests`} />
              {listing.beds && <InfoChip icon="bed-outline" label={`${listing.beds} beds`} />}
              {listing.baths && <InfoChip icon="water-outline" label={`${listing.baths} baths`} />}
              <InfoChip icon="home-outline" label={listing.type} />
            </View>
          </ScrollView>

          <View className="h-px bg-divider mb-6" />

          {/* ── Host card ───────────────────────────────────────────────── */}
          {listing.host && (
            <View className="flex-row items-center gap-4 bg-surface rounded-2xl p-4 mb-6 border border-border">
              {listing.host.avatar ? (
                <Image
                  source={{ uri: listing.host.avatar }}
                  style={{ width: 52, height: 52, borderRadius: 26 }}
                  contentFit="cover"
                />
              ) : (
                <View className="w-[52px] h-[52px] rounded-full bg-primary/15 items-center justify-center">
                  <Text className="text-xl font-bold text-primary">
                    {listing.host.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View className="flex-1">
                <Text className="text-xs text-textSecondary font-medium mb-0.5">Hosted by</Text>
                <Text className="text-base font-bold text-textPrimary">{listing.host.name}</Text>
                {hostSince && (
                  <Text className="text-xs text-textMuted mt-0.5">
                    Member since {hostSince} {isSuperhost ? '· ⭐ Superhost' : ''}
                  </Text>
                )}
              </View>
              {isSuperhost && (
                <View className="bg-amber-400 rounded-full p-2">
                  <Ionicons name="ribbon" size={18} color="white" />
                </View>
              )}
            </View>
          )}

          {/* ── Description ─────────────────────────────────────────────── */}
          {listing.description && (
            <View className="mb-6">
              <Text className="text-xl font-bold text-textPrimary mb-3">About this place</Text>
              <Text className="text-sm text-textSecondary leading-6">{listing.description}</Text>
            </View>
          )}

          <View className="h-px bg-divider mb-6" />

          {/* ── Amenities ───────────────────────────────────────────────── */}
          {listing.amenities && listing.amenities.length > 0 && (
            <View className="mb-6">
              <Text className="text-xl font-bold text-textPrimary mb-4">Amenities</Text>
              <View className="flex-row flex-wrap gap-3">
                {listing.amenities.map((a) => (
                  <View
                    key={a}
                    className="flex-row items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2.5"
                  >
                    <MaterialIcons name={getAmenityIcon(a) as any} size={18} color={Colors.primary} />
                    <Text className="text-sm text-textSecondary font-medium">{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {listing.amenities && listing.amenities.length > 0 && (
            <View className="h-px bg-divider mb-6" />
          )}

          {/* ── Pricing tiers preview ────────────────────────────────────── */}
          {pricings.length > 0 && (
            <View className="mb-6">
              <Text className="text-xl font-bold text-textPrimary mb-1">Room Options</Text>
              <Text className="text-sm text-textSecondary mb-4">
                Choose your package when booking
              </Text>
              <View className="gap-3">
                {pricings.map((tier) => (
                  <View
                    key={tier.id}
                    className="flex-row items-center justify-between bg-surface border border-border rounded-xl px-4 py-3"
                  >
                    <View className="flex-1 mr-3">
                      <Text className="text-sm font-bold text-textPrimary">{tier.name}</Text>
                      {tier.description && (
                        <Text className="text-xs text-textSecondary mt-0.5" numberOfLines={1}>
                          {tier.description}
                        </Text>
                      )}
                    </View>
                    <Text className="text-sm font-bold text-primary">${tier.price}/night</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {pricings.length > 0 && <View className="h-px bg-divider mb-6" />}

          {/* ── Reviews ─────────────────────────────────────────────────── */}
          <View className="mb-6">
            <ReviewsSection
              listingId={listing.id}
              rating={rating}
              totalReviews={listing.reviews ?? 0}
            />
          </View>
        </View>
      </Animated.ScrollView>

      {/* ── Sticky booking footer ──────────────────────────────────────────── */}
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}
        className="bg-white border-t border-border"
      >
        <View className="flex-row items-center justify-between">
          <View>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-2xl font-bold text-textPrimary">${listing.pricePerNight}</Text>
              <Text className="text-sm text-textSecondary">/ night</Text>
            </View>
            {rating > 0 && (
              <View className="flex-row items-center gap-1 mt-0.5">
                <StarRow rating={rating} size={12} />
                <Text className="text-xs text-textSecondary">({listing.reviews ?? 0})</Text>
              </View>
            )}
          </View>

          {user ? !isOwnListing ? (
            <TouchableOpacity
              onPress={() => bottomSheetRef.current?.present()}
              className="bg-primary rounded-2xl px-8 py-3.5"
              activeOpacity={0.85}
              style={styles.reserveBtn}
            >
              <Text className="text-white font-bold text-base">Reserve</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => router.push(`/listing/${id}/edit`)}
              className="bg-primary rounded-2xl px-8 py-3.5"
              activeOpacity={0.85}
              style={styles.reserveBtn}
            >
              <Text className="text-white font-bold text-base">Manage</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => router.push(`/(auth)/login`)}
              className="bg-primary rounded-2xl px-8 py-3.5"
              activeOpacity={0.85}
              style={styles.reserveBtn}
            >
              <Text className="text-white font-bold text-base">Login</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Sticky Header ─────────────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.stickyHeader,
          {
            paddingTop: insets.top,
            height: insets.top + 50,
            opacity: scrollY.interpolate({
              inputRange: [HERO_H - 100, HERO_H - 50],
              outputRange: [0, 1],
              extrapolate: 'clamp',
            }),
          },
        ]}
        pointerEvents={isScrolled ? 'box-none' : 'none'}
      >
        <View style={styles.stickyHeaderInner}>
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 items-center justify-center"
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={handleShare}
              className="w-10 h-10 items-center justify-center"
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
            {!isOwnListing && (
              <TouchableOpacity
                onPress={() => listing && toggle(listing.id, listing.title)}
                className="w-10 h-10 items-center justify-center"
                activeOpacity={0.8}
              >
                <Ionicons
                  name={listing && isSaved(listing.id) ? "heart" : "heart-outline"}
                  size={22}
                  color={listing && isSaved(listing.id) ? Colors.error : Colors.textPrimary}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Animated.View>

      {/* ── Image Gallery Modal ───────────────────────────────────────────── */}
      <ImageGalleryModal
        images={images}
        visible={galleryVisible}
        initialIndex={galleryIndex}
        onClose={() => setGalleryVisible(false)}
      />

      {/* ── Booking Bottom Sheet ──────────────────────────────────────────── */}
      <BookingBottomSheet
        listingId={listing.id}
        basePrice={listing.pricePerNight}
        pricings={pricings}
        maxGuests={listing.guests ?? 10}
        bottomSheetRef={bottomSheetRef}
      />
    </>
  );
}

const styles = StyleSheet.create({
  topGrad: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'linear-gradient(to bottom, rgba(0,0,0,0.45), transparent)',
    // backgroundColor: 'transparent',
    // RN gradient via opacity trick on a dark bg
  },
  topBtns: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thumbStrip: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
  },
  thumb: {
    width: 58,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbActive: {
    borderColor: 'white',
  },
  moreThumb: {
    width: 58,
    height: 42,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterPill: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 12,
  },
  reserveBtn: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    zIndex: 50,
  },
  stickyHeaderInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
});
