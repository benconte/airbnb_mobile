import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Alert,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Shadow } from '@/constants/theme';
import { useTrips, useCancelBooking, TripBooking, BookingStatus } from '@/features/guest/listings/hooks/useTrips';

// ── Date helpers (no external library) ────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDate(iso: string) { return new Date(iso); }

function fmtMonthDay(d: Date) { return `${MONTHS[d.getMonth()]} ${d.getDate()}`; }
function fmtYear(d: Date) { return String(d.getFullYear()); }
function diffDays(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
function isPastDate(d: Date) { return d.getTime() < Date.now(); }

const BLURHASH =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';
const FALLBACK =
  'https://images.unsplash.com/photo-1560347876-aeef00ee58a4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';

// ── Status helpers ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<BookingStatus, { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  PENDING: { label: 'Pending', color: '#D97706', bg: '#FEF3C7', icon: 'time-outline' },
  CONFIRMED: { label: 'Confirmed', color: '#059669', bg: '#D1FAE5', icon: 'checkmark-circle-outline' },
  CANCELLED: { label: 'Cancelled', color: '#DC2626', bg: '#FEE2E2', icon: 'close-circle-outline' },
};

// ── Trip Card ─────────────────────────────────────────────────────────────────

function TripCard({ booking, index, onCancel }: { booking: TripBooking; index: number; onCancel: () => void }) {
  const { listing, status, checkIn, checkOut, guests, totalPrice } = booking;
  const cfg = STATUS_CONFIG[status];
  const imageUrl = listing.photos?.[0]?.url ?? FALLBACK;
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);
  const nights = diffDays(checkInDate, checkOutDate);
  const isUpcoming = !isPastDate(checkInDate) && status !== 'CANCELLED';
  const canCancel = status === 'PENDING' || (status === 'CONFIRMED' && isUpcoming);

  const handleCancel = () => {
    onCancel();
    // Alert.alert(
    //   'Cancel booking?',
    //   'This action cannot be undone. Are you sure you want to cancel?',
    //   [
    //     { text: 'Keep booking', style: 'cancel' },
    //     { text: 'Cancel booking', style: 'destructive', onPress: onCancel },
    //   ],
    // );
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 70).springify().damping(18)}
      style={styles.card}
    >
      {/* Image */}
      <Link href={`/listing/${listing.id}`} asChild>
        <Pressable style={styles.imageWrap}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.cardImage}
            placeholder={BLURHASH}
            contentFit="cover"
            transition={400}
          />
          {/* Status pill */}
          <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon} size={13} color={cfg.color} />
            <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
          {/* Type badge */}
          <View style={styles.typePill}>
            <Text style={styles.typePillText}>
              {listing.type}
            </Text>
          </View>
        </Pressable>
      </Link>

      {/* Info */}
      <View style={styles.infoWrap}>
        {/* Title + price */}
        <View style={styles.titleRow}>
          <Link href={`/listing/${listing.id}`} asChild>
            <TouchableOpacity style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
            </TouchableOpacity>
          </Link>
          <View style={styles.totalWrap}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalPrice}>${totalPrice.toFixed(0)}</Text>
          </View>
        </View>

        {/* Location */}
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
          <Text style={styles.locationText} numberOfLines={1}>{listing.location}</Text>
        </View>

        {/* Dates card */}
        <View style={styles.datesCard}>
          <View style={styles.dateBlock}>
            <Text style={styles.dateLabel}>Check-in</Text>
            <Text style={styles.dateValue}>{fmtMonthDay(checkInDate)}</Text>
            <Text style={styles.dateYear}>{fmtYear(checkInDate)}</Text>
          </View>
          <View style={styles.dateDivider}>
            <View style={styles.dateLine} />
            <View style={styles.nightsBubble}>
              <Text style={styles.nightsText}>{nights}n</Text>
            </View>
            <View style={styles.dateLine} />
          </View>
          <View style={styles.dateBlock}>
            <Text style={styles.dateLabel}>Check-out</Text>
            <Text style={styles.dateValue}>{fmtMonthDay(checkOutDate)}</Text>
            <Text style={styles.dateYear}>{fmtYear(checkOutDate)}</Text>
          </View>
          <View style={styles.guestsBlock}>
            <Ionicons name="people-outline" size={15} color={Colors.textSecondary} />
            <Text style={styles.guestsText}>{guests} guest{guests > 1 ? 's' : ''}</Text>
          </View>
        </View>

        {/* Host */}
        {listing.host && (
          <View style={styles.hostRow}>
            <View style={styles.hostAvatar}>
              {listing.host.avatar ? (
                <Image source={{ uri: listing.host.avatar }} style={styles.hostAvatarImg} contentFit="cover" />
              ) : (
                <Ionicons name="person" size={16} color={Colors.textSecondary} />
              )}
            </View>
            <Text style={styles.hostName}>Hosted by {listing.host.name}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsRow}>
          <Link href={`/listing/${listing.id}`} asChild>
            <TouchableOpacity style={styles.viewBtn}>
              <Text style={styles.viewBtnText}>View listing</Text>
            </TouchableOpacity>
          </Link>
          {(status !== 'CANCELLED' && status !== 'PENDING') && (
            <Link href={{ pathname: "/(guest)/disputes", params: { bookingId: booking.id } }} asChild>
              <TouchableOpacity style={styles.disputeBtn}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.warning} />
                <Text style={styles.disputeBtnText}>Dispute</Text>
              </TouchableOpacity>
            </Link>
          )}
          {canCancel && (
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Ionicons name="close-outline" size={16} color={Colors.error} />
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────

function EmptyTrips() {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name="briefcase-outline" size={44} color={Colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>No trips planned</Text>
      <Text style={styles.emptySub}>
        When you book a place, your trips will appear here.
      </Text>
      <Link href="/(guest)/search" asChild>
        <TouchableOpacity style={styles.exploreBtn}>
          <Ionicons name="search-outline" size={16} color="#fff" />
          <Text style={styles.exploreBtnText}>Find a place</Text>
        </TouchableOpacity>
      </Link>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────

type Tab = 'upcoming' | 'past' | 'cancelled';

export default function TripsScreen() {
  const { data: trips = [], isLoading, error, refetch } = useTrips();
  const { mutate: cancelBooking, isPending: cancelling } = useCancelBooking();
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Partition trips
  const upcoming = trips.filter((t) =>
    (t.status === 'PENDING' || t.status === 'CONFIRMED') && !isPastDate(parseDate(t.checkIn)),
  );
  const past = trips.filter((t) =>
    t.status === 'CONFIRMED' && isPastDate(parseDate(t.checkIn)),
  );
  const cancelled = trips.filter((t) => t.status === 'CANCELLED');

  const tabData: Record<Tab, TripBooking[]> = {
    upcoming,
    past,
    cancelled,
  };

  const displayTrips = tabData[activeTab];

  const TABS: { key: Tab; label: string; count: number }[] = [
    { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { key: 'past', label: 'Past', count: past.length },
    { key: 'cancelled', label: 'Cancelled', count: cancelled.length },
  ];

  const renderItem = useCallback(
    ({ item, index }: { item: TripBooking; index: number }) => (
      <TripCard
        booking={item}
        index={index}
        onCancel={() => cancelBooking(item.id)}
      />
    ),
    [cancelBooking],
  );

  const renderHeader = () => (
    <View>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Trips</Text>
        {trips.length > 0 && (
          <View style={styles.countChip}>
            <Text style={styles.countText}>{trips.length} total</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, activeTab === t.key && styles.tabActive]}
            onPress={() => setActiveTab(t.key)}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>
              {t.label}
            </Text>
            {t.count > 0 && (
              <View style={[styles.tabBadge, activeTab === t.key && styles.tabBadgeActive]}>
                <Text style={[styles.tabBadgeText, activeTab === t.key && styles.tabBadgeTextActive]}>
                  {t.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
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
        <Text style={styles.errorText}>Couldn't load trips</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {cancelling && (
        <View style={styles.cancelOverlay}>
          <ActivityIndicator color="#fff" />
          <Text style={styles.cancelOverlayText}>Cancelling…</Text>
        </View>
      )}
      <FlatList
        data={displayTrips}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          displayTrips.length === 0 && trips.length === 0 ? (
            <EmptyTrips />
          ) : (
            <View style={styles.tabEmptyState}>
              <Ionicons name="calendar-outline" size={36} color={Colors.textMuted} style={{ marginBottom: 12 }} />
              <Text style={styles.tabEmptyText}>No {activeTab} trips</Text>
            </View>
          )
        }
        contentContainerStyle={[
          styles.listContent,
          displayTrips.length === 0 && trips.length === 0 && { flex: 1 },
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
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
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.info,
  },
  // Tabs
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9F9F9',
  },
  tabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabLabelActive: {
    color: '#fff',
  },
  tabBadge: {
    backgroundColor: '#E5E7EB',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabBadgeTextActive: {
    color: '#fff',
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
    height: 160,
    backgroundColor: Colors.surface,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  statusPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  typePill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typePillText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  infoWrap: {
    padding: 14,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  totalWrap: {
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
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
  // Dates
  datesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    marginTop: 4,
    gap: 6,
  },
  dateBlock: {
    alignItems: 'center',
    gap: 1,
  },
  dateLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  dateYear: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  dateDivider: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  nightsBubble: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  nightsText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  guestsBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
    paddingLeft: 10,
    marginLeft: 4,
  },
  guestsText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  // Host
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hostAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hostAvatarImg: {
    width: '100%',
    height: '100%',
  },
  hostName: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  // Actions
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  viewBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.error,
    paddingHorizontal: 14,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.error,
  },
  disputeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.warning,
    paddingHorizontal: 14,
  },
  disputeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.warning,
  },
  // Empty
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
    backgroundColor: '#EFF6FF',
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
  tabEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  tabEmptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    fontWeight: '500',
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
  cancelOverlay: {
    position: 'absolute',
    bottom: 120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    zIndex: 100,
  },
  cancelOverlayText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
