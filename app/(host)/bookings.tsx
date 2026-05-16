import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, FontFamily, Radius, Shadow } from '@/constants/theme';
import { useHostBookings, useUpdateBookingStatus } from '@/features/host/hooks/useHostData';
import type { HostBooking, BookingStatus } from '@/features/host/types/host';

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_TABS: { label: string; value: string }[] = [
  { label: 'All',       value: '' },
  { label: 'Pending',   value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

function statusStyle(status: BookingStatus) {
  return {
    PENDING:   { color: Colors.warning, bg: '#FFFBEB', label: 'Pending' },
    CONFIRMED: { color: Colors.success, bg: '#ECFDF5', label: 'Confirmed' },
    CANCELLED: { color: Colors.error,   bg: '#FEF2F2', label: 'Cancelled' },
  }[status];
}

function fmt(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtPrice(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

// ── Booking card ──────────────────────────────────────────────────────────────

function BookingCard({ booking }: { booking: HostBooking }) {
  const st = statusStyle(booking.status);
  const updateMutation = useUpdateBookingStatus();

  const handleAction = (newStatus: 'CONFIRMED' | 'CANCELLED') => {
    Alert.alert(
      newStatus === 'CONFIRMED' ? 'Confirm Booking' : 'Cancel Booking',
      `Are you sure you want to ${newStatus === 'CONFIRMED' ? 'confirm' : 'cancel'} this booking?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: newStatus === 'CANCELLED' ? 'destructive' : 'default',
          onPress: () =>
            updateMutation.mutate({ id: booking.id, status: newStatus }, {
              onError: (e) => Alert.alert('Error', e.message),
            }),
        },
      ],
    );
  };

  const initial = booking.guest.name.charAt(0).toUpperCase();

  return (
    <Animated.View entering={FadeInDown.springify()} style={styles.card}>
      {/* Guest row */}
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          {booking.guest.avatar ? (
            <Image source={{ uri: booking.guest.avatar }} style={styles.avatarImg} contentFit="cover" />
          ) : (
            <Text style={styles.avatarText}>{initial}</Text>
          )}
        </View>
        <View style={styles.guestInfo}>
          <Text style={styles.guestName} numberOfLines={1}>{booking.guest.name}</Text>
          <Text style={styles.listingTitle} numberOfLines={1}>{booking.listing.title}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: st.bg }]}>
          <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
        </View>
      </View>

      {/* Dates + price */}
      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={14} color={Colors.textMuted} />
          <Text style={styles.metaText}>{fmt(booking.checkIn)} → {fmt(booking.checkOut)}</Text>
        </View>
        <Text style={styles.price}>{fmtPrice(booking.totalPrice)}</Text>
      </View>

      {/* Actions for PENDING */}
      {booking.status === 'PENDING' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.confirmBtn]}
            onPress={() => handleAction('CONFIRMED')}
            disabled={updateMutation.isPending}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-outline" size={15} color="#fff" />
            <Text style={styles.actionBtnText}>Confirm</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.cancelBtn]}
            onPress={() => handleAction('CANCELLED')}
            disabled={updateMutation.isPending}
            activeOpacity={0.8}
          >
            <Ionicons name="close-outline" size={15} color={Colors.error} />
            <Text style={[styles.actionBtnText, { color: Colors.error }]}>Decline</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function HostBookingsScreen() {
  const [activeTab, setActiveTab] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch, isRefetching } = useHostBookings(
    page, 15, activeTab || undefined,
  );

  const bookings = data?.data ?? [];
  const meta = data?.meta;

  const renderItem = useCallback(
    ({ item }: { item: HostBooking }) => <BookingCard booking={item} />,
    [],
  );

  return (
    <View style={styles.root}>
      {/* ── Tab filter ── */}
      <View style={styles.tabs}>
        {STATUS_TABS.map((t) => (
          <TouchableOpacity
            key={t.value}
            style={[styles.tab, activeTab === t.value && styles.tabActive]}
            onPress={() => { setActiveTab(t.value); setPage(1); }}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabText, activeTab === t.value && styles.tabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={40} color={Colors.error} />
          <Text style={styles.emptyTitle}>Failed to load bookings</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : bookings.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="calendar-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No bookings yet</Text>
          <Text style={styles.emptySubText}>Booking requests from guests will appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(b) => b.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />
          }
          ListFooterComponent={
            meta && meta.totalPages > 1 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnOff]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => p - 1)}
                >
                  <Ionicons name="chevron-back" size={16} color={page <= 1 ? Colors.textMuted : Colors.primary} />
                  <Text style={[styles.pageBtnText, page <= 1 && { color: Colors.textMuted }]}>Prev</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>{meta.page} / {meta.totalPages}</Text>
                <TouchableOpacity
                  style={[styles.pageBtn, page >= meta.totalPages && styles.pageBtnOff]}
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

  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  tabTextActive: { color: '#fff', fontFamily: FontFamily.bold },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  emptyTitle: { fontSize: 17, fontFamily: FontFamily.bold, color: Colors.textPrimary, textAlign: 'center' },
  emptySubText: { fontSize: 13, fontFamily: FontFamily.sans, color: Colors.textMuted, textAlign: 'center' },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  retryText: { fontSize: 14, fontFamily: FontFamily.bold, color: '#fff' },

  list: { padding: 16, gap: 12, paddingBottom: 32 },

  card: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 10,
    ...Shadow.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: { width: 44, height: 44 },
  avatarText: { fontSize: 16, fontFamily: FontFamily.bold, color: Colors.primary },
  guestInfo: { flex: 1, gap: 2 },
  guestName: { fontSize: 14, fontFamily: FontFamily.bold, color: Colors.textPrimary },
  listingTitle: { fontSize: 12, fontFamily: FontFamily.sans, color: Colors.textMuted },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full },
  badgeText: { fontSize: 11, fontFamily: FontFamily.bold },

  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontFamily: FontFamily.medium, color: Colors.textSecondary },
  price: { fontSize: 14, fontFamily: FontFamily.bold, color: Colors.textPrimary },

  actions: { flexDirection: 'row', gap: 8, paddingTop: 4 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radius.full,
  },
  confirmBtn: { backgroundColor: Colors.success },
  cancelBtn: {
    borderWidth: 1.5,
    borderColor: Colors.error,
    backgroundColor: '#FEF2F2',
  },
  actionBtnText: { fontSize: 13, fontFamily: FontFamily.bold, color: '#fff' },

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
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
  pageBtnOff: { borderColor: Colors.divider },
  pageBtnText: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.primary },
  pageInfo: { fontSize: 13, fontFamily: FontFamily.medium, color: Colors.textSecondary },
});
