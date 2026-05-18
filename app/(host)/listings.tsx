import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeOutDown, Layout } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, Shadow, Radius } from '@/constants/theme';
import { useHostListings, useDeleteListing } from '@/features/host/hooks/useHostData';
import type { HostListing } from '@/features/host/types/host';

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function typeBadgeStyle(type: string): { label: string; color: string; bg: string } {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    APARTMENT: { label: 'Apartment', color: '#6366f1', bg: '#EEF2FF' },
    HOUSE: { label: 'House', color: Colors.success, bg: '#ECFDF5' },
    VILLA: { label: 'Villa', color: '#8b5cf6', bg: '#F5F3FF' },
    CABIN: { label: 'Cabin', color: Colors.warning, bg: '#FFFBEB' },
  };
  return map[type] ?? { label: type, color: Colors.textSecondary, bg: Colors.surface };
}

// ── Listing card ──────────────────────────────────────────────────────────────

function ListingCard({
  listing,
  onDelete,
  onEdit,
  onPress,
}: {
  listing: HostListing;
  onDelete: () => void;
  onEdit: () => void;
  onPress: () => void;
}) {
  const badge = typeBadgeStyle(listing.type);
  const photo = listing.photos[0];

  return (
    <Animated.View
      entering={FadeInDown.springify()}
      exiting={FadeOutDown.duration(200)}
      layout={Layout.springify()}
      style={styles.card}
    >
      <TouchableOpacity
        style={styles.cardInner}
        onPress={!listing.isApproved ? onPress : () => { }}
        activeOpacity={0.85}
        disabled={!listing.isApproved}
      >
        {/* Photo */}
        <View style={styles.photoWrap}>
          {photo ? (
            <Image source={{ uri: photo.url }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Ionicons name="image-outline" size={28} color={Colors.textMuted} />
            </View>
          )}

          {/* Type badge */}
          <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.typeBadgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={Colors.textMuted} />
            <Text style={styles.location} numberOfLines={1}>{listing.location}</Text>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Ionicons name="cash-outline" size={13} color={Colors.success} />
              <Text style={styles.statText}>{fmtCurrency(listing.pricePerNight)}/night</Text>
            </View>
            <View style={styles.stat}>
              <Ionicons name="people-outline" size={13} color={Colors.info} />
              <Text style={styles.statText}>{listing.guests} guests</Text>
            </View>
            {listing.rating != null && (
              <View style={styles.stat}>
                <Ionicons name="star" size={12} color={Colors.warning} />
                <Text style={styles.statText}>{listing.rating.toFixed(1)}</Text>
              </View>
            )}
          </View>

          {/* Counts */}
          <View style={styles.countsRow}>
            <View style={styles.countChip}>
              <Ionicons name="calendar-outline" size={12} color={Colors.primary} />
              <Text style={styles.countText}>{listing._count.bookings} bookings</Text>
            </View>
            <View style={styles.countChip}>
              <Ionicons name="chatbubble-outline" size={12} color="#6366f1" />
              <Text style={styles.countText}>{listing._count.reviews} reviews</Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={onEdit} activeOpacity={0.7}>
            <Ionicons name="pencil-outline" size={17} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onPress}
            activeOpacity={0.7}
            disabled={!listing.isApproved}
          >
            {listing.isApproved ? (
              <Ionicons name="eye-outline" size={17} color="#6366f1" />
            ) : (
              <Ionicons name="eye-off-outline" size={17} color={Colors.textMuted} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={onDelete}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={17} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.emptyWrap}>
      <Animated.View entering={FadeInDown.delay(100).springify()}>
        <View style={styles.emptyIcon}>
          <Ionicons name="home-outline" size={48} color={Colors.textMuted} />
        </View>
        <Text style={styles.emptyTitle}>No listings yet</Text>
        <Text style={styles.emptySubText}>
          Start earning by adding your first property
        </Text>
        <TouchableOpacity style={styles.emptyBtn} onPress={onAdd} activeOpacity={0.85}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.emptyBtnText}>Add Your First Listing</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function HostListingsScreen() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch, isRefetching } = useHostListings(page, 10);
  const deleteMutation = useDeleteListing();

  const listings = data?.data ?? [];
  const meta = data?.meta;

  const handleDelete = useCallback(
    (listing: HostListing) => {
      Alert.alert(
        'Delete Listing',
        `Are you sure you want to delete "${listing.title}"? This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () =>
              deleteMutation.mutate(listing.id, {
                onError: (err) => Alert.alert('Error', err.message ?? 'Failed to delete'),
              }),
          },
        ],
      );
    },
    [deleteMutation],
  );

  const handleEdit = useCallback(
    (listing: HostListing) => {
      router.push({ pathname: '/(host)/edit-listing', params: { id: listing.id } } as never);
    },
    [router],
  );

  const handleAdd = useCallback(() => router.push('/(host)/add-listing' as never), [router]);

  const renderItem = useCallback(
    ({ item }: { item: HostListing }) => (
      <ListingCard
        listing={item}
        onDelete={() => handleDelete(item)}
        onEdit={() => handleEdit(item)}
        onPress={() => router.push(`/listing/${item.id}` as never)}
      />
    ),
    [handleDelete, handleEdit, router],
  );

  return (
    <View style={styles.root}>
      {/* ── Header row ── */}
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.pageTitle}>My Listings</Text>
          {meta && (
            <Text style={styles.pageSub}>
              {meta.total} listing{meta.total !== 1 ? 's' : ''}
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd} activeOpacity={0.85}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Listing</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="alert-circle-outline" size={40} color={Colors.error} />
          <Text style={styles.emptyTitle}>Failed to load listings</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : listings.length === 0 ? (
        <EmptyState onAdd={handleAdd} />
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={Colors.primary}
            />
          }
          // Pagination footer
          ListFooterComponent={
            meta && meta.totalPages > 1 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => p - 1)}
                >
                  <Ionicons name="chevron-back" size={16} color={page <= 1 ? Colors.textMuted : Colors.primary} />
                  <Text style={[styles.pageBtnText, page <= 1 && { color: Colors.textMuted }]}>Prev</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>
                  {meta.page} / {meta.totalPages}
                </Text>
                <TouchableOpacity
                  style={[styles.pageBtn, page >= meta.totalPages && styles.pageBtnDisabled]}
                  disabled={page >= meta.totalPages}
                  onPress={() => setPage((p) => p + 1)}
                >
                  <Text style={[styles.pageBtnText, page >= meta.totalPages && { color: Colors.textMuted }]}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color={page >= meta.totalPages ? Colors.textMuted : Colors.primary} />
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surface },

  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  pageTitle: {
    fontSize: 20,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.full,
    ...Shadow.sm,
  },
  addBtnText: {
    fontSize: 13,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  list: { padding: 16, gap: 12, paddingBottom: 32 },

  // Listing card
  card: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  cardInner: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  photoWrap: {
    width: 86,
    height: 86,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    flexShrink: 0,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: {
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 9,
    fontFamily: FontFamily.bold,
  },

  info: { flex: 1, gap: 4 },
  title: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  location: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  statText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
  countsRow: { flexDirection: 'row', gap: 8 },
  countChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countText: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },

  actions: {
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: { backgroundColor: '#FEF2F2' },

  // Empty state
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    alignSelf: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.full,
    alignSelf: 'center',
    ...Shadow.md,
  },
  emptyBtnText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },

  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  retryText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },

  // Pagination
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  pageBtnDisabled: { borderColor: Colors.divider },
  pageBtnText: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.primary,
  },
  pageInfo: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Colors.textSecondary,
  },
});
