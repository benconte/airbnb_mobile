import React, { useState, memo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Colors, Shadow } from '@/constants/theme';
import type { Listing } from '../types';
import { ImageViewModal } from './ImageViewModal';

const CARD_IMAGE_HEIGHT = 220;

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1560347876-aeef00ee58a4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';

const BLURHASH =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

interface SearchListingCardProps {
  listing: Listing;
  saved: boolean;
  onToggleSave: () => void;
  index?: number;
}

function SearchListingCardComponent({
  listing,
  saved,
  onToggleSave,
  index = 0,
}: SearchListingCardProps) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);

  const images = listing.photos?.map((p) => p.url).filter(Boolean) ?? [];
  const primaryImage = images[0] ?? FALLBACK_IMAGE;
  const allImages = images.length > 0 ? images : [FALLBACK_IMAGE];

  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const isLuxury = listing.pricePerNight > 300;
  const isSuperhost = (listing.rating ?? 0) >= 4.8;

  const handleHeartPress = useCallback(() => {
    heartScale.value = withSpring(1.3, { damping: 6 }, () => {
      heartScale.value = withSpring(1);
    });
    onToggleSave();
  }, [heartScale, onToggleSave]);

  const openGallery = useCallback((startIndex: number) => {
    setGalleryIndex(startIndex);
    setGalleryOpen(true);
  }, []);

  return (
    <>
      <Animated.View
        entering={FadeInDown.delay(index * 60).springify().damping(20)}
        style={styles.card}
      >
        {/* ── Image Section ── */}
        <Pressable onPress={() => openGallery(0)} style={styles.imageContainer}>
          <Image
            source={{ uri: primaryImage }}
            style={styles.mainImage}
            placeholder={BLURHASH}
            contentFit="cover"
            transition={400}
          />

          {/* Gradient overlay */}
          <View style={styles.imageGradient} />

          {/* Top-left badges */}
          <View style={styles.topLeftBadges}>
            <View style={styles.priceBadge}>
              <Text style={styles.priceText}>${listing.pricePerNight}</Text>
              <Text style={styles.priceNight}>/night</Text>
            </View>
            {isSuperhost && (
              <View style={[styles.tagBadge, styles.superhostBadge]}>
                <Ionicons name="ribbon-outline" size={11} color="#F59E0B" />
                <Text style={styles.superhostText}>Superhost</Text>
              </View>
            )}
            {isLuxury && (
              <View style={[styles.tagBadge, styles.luxuryBadge]}>
                <Ionicons name="diamond-outline" size={11} color="#C084FC" />
                <Text style={styles.luxuryText}>Luxury</Text>
              </View>
            )}
          </View>

          {/* Top-right: Heart */}
          <TouchableOpacity
            onPress={handleHeartPress}
            style={styles.heartBtn}
            hitSlop={8}
            activeOpacity={0.8}
          >
            <Animated.View style={heartStyle}>
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={22}
                color={saved ? Colors.primary : '#fff'}
              />
            </Animated.View>
          </TouchableOpacity>

          {/* Bottom-right: Photo count pill */}
          {allImages.length > 1 && (
            <TouchableOpacity
              style={styles.photoPill}
              onPress={() => openGallery(0)}
              hitSlop={4}
            >
              <Ionicons name="images-outline" size={13} color="#fff" />
              <Text style={styles.photoPillText}>{allImages.length}</Text>
            </TouchableOpacity>
          )}

          {/* Thumbnail strip */}
          {allImages.length > 1 && (
            <View style={styles.thumbStrip}>
              {allImages.slice(1, 4).map((img, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => openGallery(i + 1)}
                  style={[
                    styles.thumb,
                    i === 0 && { marginLeft: 0 },
                    i === allImages.slice(1, 4).length - 1 &&
                      allImages.length > 4 && { opacity: 0.65 },
                  ]}
                  activeOpacity={0.85}
                >
                  <Image
                    source={{ uri: img }}
                    style={styles.thumbImage}
                    contentFit="cover"
                    transition={200}
                  />
                  {i === 2 && allImages.length > 4 && (
                    <View style={styles.moreOverlay}>
                      <Text style={styles.moreText}>+{allImages.length - 4}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Pressable>

        {/* ── Content Section ── */}
        <Link href={`/listing/${listing.id}`} asChild>
          <TouchableOpacity activeOpacity={0.92} style={styles.content}>
            {/* Row 1: Type badge + Rating */}
            <View style={styles.metaRow}>
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>
                  {listing.type.charAt(0) + listing.type.slice(1).toLowerCase()}
                </Text>
              </View>

              {listing.rating !== null && (
                <View style={styles.ratingPill}>
                  <Ionicons name="star" size={12} color={Colors.primary} />
                  <Text style={styles.ratingText}>
                    {(listing.rating ?? 0).toFixed(1)}
                  </Text>
                  {listing.reviews > 0 && (
                    <Text style={styles.reviewCount}>({listing.reviews})</Text>
                  )}
                </View>
              )}
            </View>

            {/* Title */}
            <Text style={styles.title} numberOfLines={1}>
              {listing.title}
            </Text>

            {/* Location */}
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {listing.location}
              </Text>
            </View>

            {/* Specs row */}
            <View style={styles.specsRow}>
              {listing.guests > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="people-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.guests} guests</Text>
                </View>
              )}
              {listing.beds !== undefined && listing.beds !== null && listing.beds > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="bed-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.beds} beds</Text>
                </View>
              )}
              {listing.baths !== undefined && listing.baths !== null && listing.baths > 0 && (
                <View style={styles.spec}>
                  <Ionicons name="water-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.specText}>{listing.baths} baths</Text>
                </View>
              )}
            </View>

            {/* Description */}
            {listing.description && (
              <Text style={styles.description} numberOfLines={2}>
                {listing.description}
              </Text>
            )}
          </TouchableOpacity>
        </Link>
      </Animated.View>

      {/* Full-screen image gallery */}
      <ImageViewModal
        images={allImages}
        initialIndex={galleryIndex}
        visible={galleryOpen}
        onClose={() => setGalleryOpen(false)}
      />
    </>
  );
}

export const SearchListingCard = memo(SearchListingCardComponent);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    overflow: 'hidden',
    ...Shadow.md,
    borderWidth: 1,
    borderColor: '#EEE8E6',
  },
  // Image
  imageContainer: {
    width: '100%',
    height: CARD_IMAGE_HEIGHT,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  mainImage: {
    width: '100%',
    height: CARD_IMAGE_HEIGHT,
  },
  imageGradient: {
    ...StyleSheet.absoluteFillObject,
    // subtle bottom gradient effect — handled by image overlay
  },
  topLeftBadges: {
    position: 'absolute',
    top: 12,
    left: 12,
    gap: 6,
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  priceBadge: {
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
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  superhostBadge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  luxuryBadge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  superhostText: {
    color: '#F59E0B',
    fontSize: 11,
    fontWeight: '600',
  },
  luxuryText: {
    color: '#C084FC',
    fontSize: 11,
    fontWeight: '600',
  },
  heartBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  photoPill: {
    position: 'absolute',
    top: 12,
    right: 58,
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
  // Thumbnail strip
  thumbStrip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  thumb: {
    width: 56,
    height: 42,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  // Content
  content: {
    padding: 14,
    gap: 6,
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
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ratingPill: {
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
    fontSize: 16,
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
    gap: 14,
    flexWrap: 'wrap',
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
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
});
